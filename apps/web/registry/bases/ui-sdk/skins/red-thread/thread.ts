// Ported from upstream src/video/red-thread.ts: the controls arrive as refs from the React skin, the player store is
// passed in, and the frame loop, observers and listeners stop when `signal` aborts.
/**
 * The drawn half of the Red Thread skin.
 *
 * One canvas over the picture draws everything the viewer sees: the thread that is the timeline, the play triangle it
 * folds into on pause, the preview hanging from it, the volume pull cord and the captions and fullscreen icons. It
 * reads the Video.js player store every frame and calls the store's actions; the UI SDK controls stay in the DOM,
 * invisible, for keyboard and assistive technology.
 */
/* oxlint-disable complexity -- one frame of the drawing reads and settles every spring together. */
import type { VideoPlayerStore } from "@videojs/core/dom";

type Point = [number, number];
interface Ref<T> {
  readonly current: T | null;
}

/** The skin's controls and text, which the canvas draws around, reads or moves. */
export interface RedThreadParts {
  captions: Ref<HTMLElement>;
  captionsButton: Ref<HTMLElement>;
  chapter: Ref<HTMLElement>;
  fullscreenButton: Ref<HTMLElement>;
  muteButton: Ref<HTMLElement>;
  playButton: Ref<HTMLElement>;
  timeSlider: Ref<HTMLElement>;
  volumeSlider: Ref<HTMLElement>;
}

export interface RedThreadOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  parts: RedThreadParts;
  /** Stops the frame loop and every listener. */
  signal: AbortSignal;
  store: VideoPlayerStore;
}

export interface RedThread {
  /** The captions and fullscreen icons tighten under the pointer. */
  hoverIcon: (icon: "captions" | "fullscreen", hovered: boolean) => void;
  /** Reads the thread colour and fonts again, after the accent changes. */
  restyle: () => void;
  /** Plays the stretch into fullscreen or back; `false` when the player's own fullscreen should run instead. */
  toggleFullscreen: () => boolean;
}

interface Icon {
  a: number;
  at: number;
  c: number;
  h: number;
  on: boolean;
  v: number;
}

const N = 140;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const spring = (
  x: number,
  v: number,
  target: number,
  k: number,
  c: number,
  dt: number
): [number, number] => {
  const nv = v + ((target - x) * k - v * c) * dt;
  return [x + nv * dt, nv];
};
const two = (n: number) => String(n).padStart(2, "0");
const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`;
};
/** Runs a player action, ignoring the rejection a newer seek, a source change or a refused fullscreen causes. */
export const settle = async (action: Promise<unknown>) => {
  try {
    await action;
  } catch {
    // The player already moved on.
  }
};
const nowS = () => performance.now() / 1000;
const focused = (el: HTMLElement | null) =>
  Boolean(el?.matches(":focus-visible, :has(:focus-visible)"));
// An iPhone has no fullscreen for a page's own elements, only Apple's player for the bare video. There the
// stretch ends with the skin filling the window and nothing is handed over. A frame that is most of the
// page around it (a demo page around the player) is as good as the window; in a small embed the handover stays.
const fillsWindow = () => {
  const doc = document as Document & { webkitFullscreenEnabled?: boolean };
  if (doc.fullscreenEnabled || doc.webkitFullscreenEnabled) {
    return false;
  }
  if (window.self === window.top) {
    return true;
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  try {
    // A frame on the same site is measured against the page that holds it.
    const page = window.top as Window;
    return w >= 0.9 * page.innerWidth && h >= 0.6 * page.innerHeight;
  } catch {
    // Elsewhere, against the screen as the phone is held: on its side the browser's bars take a good part of it.
    const turned = (screen.orientation?.type ?? "").startsWith("landscape");
    const long = Math.max(screen.width, screen.height);
    const short = Math.min(screen.width, screen.height);
    return (
      w >= 0.8 * (turned ? long : short) && h >= 0.5 * (turned ? short : long)
    );
  }
};

// How much of this window's height can be seen. A frame on the same site may hang below the fold of the page that
// holds it (on an iPhone, under Safari's bar); what fills the window stops where that page does.
const seenHeight = () => {
  const h = window.innerHeight;
  if (window.self === window.top) {
    return h;
  }
  try {
    const frame = window.frameElement;
    if (!frame || window.parent !== window.top) {
      return h;
    }
    const below =
      frame.getBoundingClientRect().top +
      h -
      (window.top as Window).innerHeight;
    return below > 0 ? Math.max(h - below, h / 2) : h;
  } catch {
    return h;
  }
};

const resample = (Q: Point[], n: number): Point[] => {
  const d = [0];
  for (let i = 1; i < Q.length; i += 1) {
    d.push(d[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  }
  const total = d.at(-1) ?? 0;
  const out: Point[] = [];
  let j = 1;
  for (let i = 0; i <= n; i += 1) {
    const t = (total * i) / n;
    while (j < Q.length - 1 && d[j] < t) {
      j += 1;
    }
    const a = Q[j - 1];
    const b = Q[j];
    const k = (t - d[j - 1]) / (d[j] - d[j - 1] || 1);
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  return out;
};

/** Starts drawing the thread on `canvas`; everything stops when `signal` aborts. */
export const mountRedThread = ({
  canvas,
  container,
  parts,
  signal,
  store: s,
}: RedThreadOptions): RedThread => {
  const sx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let RM = motionQuery.matches;
  let RED = "#ff4530";
  let MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  let mediaEl: HTMLMediaElement | null = null;
  const getMedia = () => {
    if (mediaEl?.isConnected) {
      return mediaEl;
    }
    mediaEl = null;
    for (const el of container.children) {
      if (el instanceof HTMLMediaElement) {
        mediaEl = el;
        break;
      }
    }
    return mediaEl;
  };

  // ── state ──────────────────────────────────────────────────────────────────────────────────
  let W = 0;
  let H = 0;
  let dpr = 1;
  let fNow = 0;
  let ready = false;
  // thread
  let sag = 1;
  let sagV = 0;
  let morph = 1;
  let morphV = 0;
  let yb = 0;
  let ybV = 0;
  let intro = RM ? 1 : 0;
  let hov = 0;
  const harm = [0, 0, 0, 0, 0, 0];
  let pluckAt = -9;
  // pointer
  let drag = false;
  let volDrag = false;
  let volHover = false;
  let tap: { x: number; y: number } | null = null;
  // On a touch screen, while the film plays with the time and icons away, a tap on the picture only brings
  // them back, as it would under a mouse just by moving; the next tap pauses.
  let reveal = false;
  let pend: { x: number; y: number } | null = null;
  // How far the pointer may wander and still count as a tap; a finger wobbles more than a mouse.
  let slop = 5;
  // A finger would hide the preview that hangs under it. For a touch the thread holds at `touchY`, above the
  // finger, and `lift` is how far above; the mouse leaves both unset.
  let touchY: number | null = null;
  let lift = 0;
  let inZone = false;
  let pu = 0.5;
  let px = 0;
  let py = 0;
  let lastSeekAt = 0;
  // time
  let dur = 0;
  let disp = 0;
  let lastMedia = -1;
  let pendingTo = -1;
  let pendingUntil = 0;
  let glide: { bead: boolean; from: number; t0: number; to: number } | null =
    null;
  // hanging preview
  let su = 0.5;
  let lastSu = 0.5;
  let signHold = 0;
  let swing = 0;
  let swingV = 0;
  let pop = 0;
  let popV = 0;
  const sprites = new Map<string, HTMLImageElement>();
  // pull cord
  let cordLen = 0;
  let cordAng = 0;
  let cordV = 0;
  // Where the browser leaves loudness to the hardware buttons (iPhone), the cord is the mute switch.
  let volumeFixed = false;
  // icons
  const ico: { cc: Icon; fs: Icon } = {
    cc: { a: 0, at: -9, c: 0, h: 0, on: false, v: 0 },
    fs: { a: 0, at: -9, c: 0, h: 0, on: false, v: 0 },
  };
  let topA = 1;
  // Left alone while the film plays, the skin lets go of the picture. `gone` runs from 0 (here) to 1 (away): the
  // thread is reeled in to the left like a tape measure, the cord runs up, the time and the icons slide out of the
  // top. Coming back it overshoots and settles, like a spring let go. With reduced motion the drawing fades instead
  // (`uiA`), and nothing moves.
  let gone = 0;
  let goneV = 0;
  let goneShown = 0;
  let landed = true;
  let wasAwake = true;
  let cordLenV = 0;
  let cordSprung = -9;
  let uiA = 1;
  let shownA = 1;
  let lastCue = "";
  let playing = false;
  let muted = false;
  let volume = 1;
  let waiting = false;

  const PAD = () => clamp(W * 0.04, 18, 40);
  const ZONE = () => H * 0.58;
  const CORDX = () => W - PAD();
  const CORD = (level: number) => 26 + level * H * 0.28;
  const CORD_MUTED = 16;
  const SIGNW = () => clamp(W * 0.13, 56, 120);
  /** Where the thread holds while the preview hangs from it. */
  const HOLD = () => Math.min(H * 0.68, H - ((SIGNW() * 9) / 16 + 58));

  motionQuery.addEventListener(
    "change",
    () => {
      RM = motionQuery.matches;
      if (RM) {
        intro = 1;
      }
    },
    { signal }
  );

  const pluck = (u0: number, a: number) => {
    if (RM) {
      return;
    }
    const u = clamp(u0, 0.04, 0.96);
    for (let k = 1; k <= 6; k += 1) {
      harm[k - 1] =
        ((2 * a) / (k * k * Math.PI * Math.PI * u * (1 - u))) *
        Math.sin(k * Math.PI * u);
    }
    pluckAt = nowS();
  };
  const kick = (icon: Icon, a: number) => {
    if (RM) {
      return;
    }
    icon.a = a;
    icon.at = nowS();
  };

  // ── actions ────────────────────────────────────────────────────────────────────────────────
  const togglePaused = () => {
    if (s.paused) {
      settle(s.play());
    } else {
      s.pause();
    }
  };
  const seekTo = (u: number) => {
    if (!dur) {
      return;
    }
    pendingTo = clamp(u, 0, 0.999) * dur;
    pendingUntil = nowS() + 2;
    settle(s.seek(pendingTo));
  };

  // ── pointer ────────────────────────────────────────────────────────────────────────────────
  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    px = e.clientX - r.left;
    py = e.clientY - r.top;
    pu = clamp((px - PAD()) / (W - 2 * PAD()), 0, 1);
  };
  const onCord = () => Math.abs(px - CORDX()) < 24 && py < cordLen + 28;
  /** The film plays and the time and icons have stepped back: the skin is fading out, or gone. */
  const away = () => playing && !s.controlsVisible;

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button) {
        return;
      }
      point(e);
      slop = e.pointerType === "mouse" ? 5 : 10;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Capture is a nicety; the gesture still works without it.
      }
      container.dataset.rtPointer = "";
      container.focus({ preventScroll: true });
      if ((e.pointerType !== "mouse" && away()) || gone > 0.5 || uiA < 0.5) {
        // The skin is leaving, or gone: nothing plucks a thread or pulls a cord nobody can see. A finger only brings
        // the skin back; a click that comes without a move first does what a click on the picture does.
        tap = { x: px, y: py };
        reveal = e.pointerType !== "mouse";
      } else if (onCord()) {
        volDrag = true;
        tap = { x: px, y: py };
      } else if (py > ZONE() && dur) {
        pend = { x: px, y: py };
        inZone = true;
        if (e.pointerType === "mouse") {
          touchY = null;
          lift = 0;
        } else {
          // The photo, its label and half a fingertip have to fit between the thread and the touch.
          touchY = clamp(py - ((SIGNW() * 9) / 16 + 68), 28, HOLD());
          lift = Math.max(0, py - touchY);
        }
      } else {
        tap = { x: px, y: py };
      }
    },
    { signal }
  );

  canvas.addEventListener(
    "pointermove",
    (e) => {
      point(e);
      if (e.pointerType === "mouse" && !drag && !volDrag) {
        inZone = py > ZONE();
        volHover = onCord();
      }
      if (pend && Math.hypot(px - pend.x, py - pend.y) > slop) {
        pend = null;
        drag = true;
        glide = null;
      }
      if (drag && nowS() - lastSeekAt > 0.15) {
        lastSeekAt = nowS();
        seekTo(pu);
      }
      if (tap && Math.hypot(px - tap.x, py - tap.y) > slop) {
        tap = null;
      }
      if (volDrag && !tap) {
        if (volumeFixed) {
          // Pull down for sound, push up for silence.
          const mute = py < (CORD_MUTED + CORD(0.6)) / 2;
          if (mute !== s.muted) {
            s.setMuted(mute);
          }
        } else {
          if (s.muted) {
            s.setMuted(false);
          }
          s.setVolume(clamp((py - 26) / (H * 0.28), 0, 1));
        }
        if (!RM) {
          cordV += (e.movementX || 0) * 0.03;
        }
      }
    },
    { signal }
  );

  const release = (e: PointerEvent) => {
    if (pend) {
      // A plain click: the preview stays where you clicked, the thread goes tight, the red runs up to it.
      pend = null;
      if (e.type === "pointerup" && dur) {
        const to = clamp(pu, 0, 0.999);
        const from = disp / dur;
        seekTo(to);
        if (!RM) {
          glide = { bead: true, from, t0: nowS(), to };
          pluck(to, 3);
          swingV += (to > from ? -1 : 1) * 2.2;
          popV = 5;
        }
        su = to;
        lastSu = to;
        signHold = nowS() + 1.1;
      }
      if (e.pointerType !== "mouse") {
        inZone = false;
      }
    } else if (drag) {
      drag = false;
      seekTo(pu);
      pluck(pu, clamp(py - lift - yb, -46, 46));
      if (e.pointerType !== "mouse") {
        inZone = false;
      }
    } else if (volDrag) {
      volDrag = false;
      if (tap) {
        s.setMuted(!s.muted);
        if (!RM) {
          cordV += 3;
        }
      }
    } else if (tap && e.type === "pointerup" && !reveal) {
      togglePaused();
    }
    tap = null;
    reveal = false;
    lift = 0;
  };
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener(
    "pointerleave",
    () => {
      if (!drag) {
        inZone = false;
      }
      volHover = false;
    },
    { signal }
  );

  // ── fullscreen: four threads reach the corners of the screen, go tight and pull the player open ──
  const fsm = {
    a: 0,
    g: 0,
    gv: 0,
    phase: "idle" as "idle" | "shoot" | "pull" | "full" | "release",
    t0: 0,
  };
  let placeholder: HTMLElement | null = null;
  let backdrop: HTMLElement | null = null;
  let ropes: HTMLCanvasElement | null = null;
  let savedStyle = "";
  let wasFullscreen = false;
  const pinContainer = (
    left: number,
    top: number,
    width: number,
    height: number
  ) => {
    const st = container.style;
    st.position = "fixed";
    st.inset = "auto";
    st.left = `${left}px`;
    st.top = `${top}px`;
    st.width = `${width}px`;
    st.height = `${height}px`;
    st.maxWidth = "none";
    st.aspectRatio = "auto";
    st.zIndex = "2147483001";
  };

  const stretchStart = () => {
    if (fsm.phase !== "idle") {
      return;
    }
    const r = container.getBoundingClientRect();
    placeholder = document.createElement("div");
    placeholder.style.cssText = `width:100%;aspect-ratio:${r.width}/${r.height};`;
    // Lift the player out of the page at the exact spot it occupies, then leave a stand-in behind it,
    // so nothing moves on the first frame.
    savedStyle = container.style.cssText;
    pinContainer(r.left, r.top, r.width, r.height);
    container.after(placeholder);
    backdrop = document.createElement("div");
    backdrop.style.cssText =
      "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2147483000";
    ropes = document.createElement("canvas");
    ropes.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483002";
    document.body.append(backdrop, ropes);

    document.documentElement.style.overflow = "hidden";
    fsm.phase = "shoot";
    fsm.t0 = nowS();
    fsm.a = 0;
    fsm.g = 0;
    fsm.gv = 0;
    wasFullscreen = false;
    kick(ico.fs, 4);
  };
  const stretchRelease = () => {
    if (fsm.phase === "full" || fsm.phase === "pull") {
      fsm.phase = "release";
    }
    kick(ico.fs, 4);
  };
  const stretchEnd = () => {
    container.style.cssText = savedStyle;
    placeholder?.remove();
    backdrop?.remove();
    ropes?.remove();
    placeholder = null;
    backdrop = null;
    ropes = null;
    document.documentElement.style.overflow = "";
    fsm.phase = "idle";
    fsm.g = 0;
    fsm.gv = 0;
  };
  signal.addEventListener("abort", () => {
    if (fsm.phase !== "idle") {
      stretchEnd();
    }
  });

  const toggleFullscreen = () => {
    if (RM && !fillsWindow()) {
      return false;
    }
    // Leaving real fullscreen is the player's job; the release follows it.
    if (s.isFullscreen) {
      return false;
    }
    if (fsm.phase === "idle") {
      stretchStart();
    } else {
      stretchRelease();
    }
    return true;
  };

  container.addEventListener(
    "keydown",
    (e) => {
      delete container.dataset.rtPointer;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key.toLowerCase() === "f") {
        if (!toggleFullscreen()) {
          settle(s.isFullscreen ? s.exitFullscreen() : s.requestFullscreen());
        }
        e.preventDefault();
      } else if (
        e.key === "Escape" &&
        fsm.phase === "full" &&
        !s.isFullscreen
      ) {
        stretchRelease();
      }
    },
    { signal }
  );

  const stretchPhase = (now: number, dt: number) => {
    // With reduced motion (only where the skin fills the window itself) each phase is a single step.
    if (fsm.phase === "shoot") {
      const k = RM ? 1 : Math.min(1, (now - fsm.t0) / 0.24);
      fsm.a = 1 - (1 - k) ** 3;
      if (k >= 1) {
        fsm.phase = "pull";
      }
    } else if (fsm.phase === "pull") {
      if (RM) {
        fsm.g = 1;
      } else {
        [fsm.g, fsm.gv] = spring(fsm.g, fsm.gv, 1, 95, 12, dt);
      }
      if (RM || (Math.abs(fsm.g - 1) < 0.012 && Math.abs(fsm.gv) < 0.12)) {
        fsm.g = 1;
        fsm.gv = 0;
        fsm.phase = "full";
        if (!fillsWindow()) {
          settle(s.requestFullscreen());
        }
      }
    } else if (fsm.phase === "full") {
      if (s.isFullscreen) {
        wasFullscreen = true;
      } else if (wasFullscreen) {
        wasFullscreen = false;
        fsm.phase = "release";
      }
    } else if (fsm.phase === "release") {
      fsm.a = 1;
      if (RM) {
        fsm.g = 0;
      } else {
        [fsm.g, fsm.gv] = spring(fsm.g, fsm.gv, 0, 130, 16, dt);
      }
      if (RM || (Math.abs(fsm.g) < 0.012 && Math.abs(fsm.gv) < 0.12)) {
        stretchEnd();
        return false;
      }
    }
    return true;
  };

  const ropeAlpha = (g: number) => {
    if (fsm.phase === "release") {
      return clamp((g - 0.25) * 2.2, 0, 1);
    }
    return fsm.phase === "pull" ? clamp((1 - g) * 4, 0, 1) : 1;
  };

  const stretchStep = (now: number, dt: number) => {
    if (fsm.phase === "idle" || !placeholder || !backdrop || !ropes) {
      return;
    }
    if (!stretchPhase(now, dt)) {
      return;
    }
    const r = placeholder.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = seenHeight();
    const { g } = fsm;
    const gc = clamp(g, 0, 1);
    const x0 = r.left * (1 - g);
    const y0 = r.top * (1 - g);
    const w = r.width + (vw - r.width) * g;
    const h = r.height + (vh - r.height) * g;
    pinContainer(x0, y0, w, h);
    container.style.borderRadius =
      gc >= 1 ? "0" : `calc(var(--rt-radius) * ${1 - gc})`;
    let shade = 0.35 * gc;
    if (fsm.phase === "shoot") {
      shade = fsm.a * 0.35;
    } else if (fsm.phase === "pull") {
      shade = 0.35;
    }
    backdrop.style.opacity = String(Math.max(shade, gc * 0.94));
    const d = Math.min(2, window.devicePixelRatio || 1);
    // The canvas for the four threads covers the whole window; they are pinned to the corners of what can be seen.
    const wh = window.innerHeight;
    if (
      ropes.width !== Math.round(vw * d) ||
      ropes.height !== Math.round(wh * d)
    ) {
      ropes.width = Math.round(vw * d);
      ropes.height = Math.round(wh * d);
    }
    const tx = ropes.getContext("2d") as CanvasRenderingContext2D;
    tx.setTransform(d, 0, 0, d, 0, 0);
    tx.clearRect(0, 0, vw, wh);
    if (fsm.phase === "full" || RM) {
      return;
    }
    tx.lineCap = "round";
    tx.lineWidth = 2.5;
    tx.strokeStyle = RED;
    tx.globalAlpha = ropeAlpha(g);
    const slack = fsm.phase === "release" ? (1 - gc) * 26 : 0;
    const m = 6;
    const corners: [number, number, number, number][] = [
      [x0, y0, m, m],
      [x0 + w, y0, vw - m, m],
      [x0 + w, y0 + h, vw - m, vh - m],
      [x0, y0 + h, m, vh - m],
    ];
    for (const [cx, cy, tx1, ty1] of corners) {
      const ex = cx + (tx1 - cx) * fsm.a;
      const ey = cy + (ty1 - cy) * fsm.a;
      tx.beginPath();
      tx.moveTo(cx, cy);
      tx.quadraticCurveTo((cx + ex) / 2, (cy + ey) / 2 + slack, ex, ey);
      tx.stroke();
      tx.beginPath();
      tx.arc(ex, ey, 3.2, 0, 7);
      tx.fillStyle = "#fff";
      tx.fill();
    }
    tx.globalAlpha = 1;
  };

  // ── drawing ────────────────────────────────────────────────────────────────────────────────
  const linePoint = (u: number, now: number): Point => {
    const env = 4 * u * (1 - u);
    let y = sag * Math.min(40, H * 0.11) * env;
    const tau = now - pluckAt;
    if (tau < 3) {
      const d = Math.exp(-3.2 * tau);
      for (let k = 1; k <= 6; k += 1) {
        y +=
          harm[k - 1] * Math.sin(k * Math.PI * u) * Math.cos(k * 24 * tau) * d;
      }
    }
    // While it plays the thread trembles with the volume.
    if (playing && !muted && !RM) {
      y +=
        volume *
        2.4 *
        env *
        Math.sin(u * 46 + now * 9) *
        (0.55 + 0.45 * Math.sin(now * 2.3 + u * 5));
    }
    // While it buffers a bump runs along the thread.
    if (waiting && !RM) {
      const c = ((now * 0.9) % 1.4) - 0.2;
      y -= 7 * Math.exp(-((u - c) * (u - c)) / 0.004);
    }
    const pmax = Math.min(46, H * 0.1);
    const pull = drag
      ? clamp(py - lift - yb, -pmax, pmax)
      : clamp((py - yb) * 0.22, -7, 7) * hov;
    if (pull) {
      const a = clamp(pu, 0.03, 0.97);
      y += u < a ? (pull * u) / a : (pull * (1 - u)) / (1 - a);
    }
    // Reeled in, the thread shortens towards its left pin and the pin follows it off the picture; while it runs,
    // its free end whips a little.
    if (gone) {
      y +=
        clamp(goneV, -4, 4) *
        2.2 *
        Math.sin(u * 9 - now * 22) *
        (0.35 + 0.65 * u);
    }
    return [
      PAD() -
        Math.max(0, gone) * (PAD() + 30) +
        u * (W - 2 * PAD()) * (1 - gone),
      yb + y,
    ];
  };

  const box = (el: HTMLElement | null): Point | null => {
    if (!el) {
      return null;
    }
    const r = el.getBoundingClientRect();
    if (!r.width) {
      return null;
    }
    const c = canvas.getBoundingClientRect();
    return [r.left - c.left + r.width / 2, r.top - c.top + r.height / 2];
  };
  const curve = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    ox: number,
    oy: number
  ) => {
    sx.beginPath();
    sx.moveTo(x0, y0);
    sx.quadraticCurveTo((x0 + x1) / 2 + ox * 2, (y0 + y1) / 2 + oy * 2, x1, y1);
    sx.stroke();
  };
  const pin = (x: number, y: number) => {
    sx.beginPath();
    sx.arc(x, y, 1.7, 0, 7);
    sx.fillStyle = "#fff";
    sx.fill();
  };

  const drawIcons = (now: number, dt: number) => {
    const vibOf = (icon: Icon) => {
      const t = now - icon.at;
      return t < 1.5 ? icon.a * Math.exp(-5 * t) * Math.cos(40 * t) : 0;
    };
    sx.lineCap = "round";
    sx.globalAlpha = topA;
    // On their way out the strands come loose from their pins.
    const slack = clamp(gone, 0, 1);
    // Captions: two strands on pins. Loose and white when off, tight and red when on.
    const ccAt = box(parts.captionsButton.current);
    if (ccAt) {
      const icon = ico.cc;
      const on = s.subtitlesShowing;
      if (on !== icon.on) {
        icon.on = on;
        kick(icon, 5);
      }
      if (RM) {
        icon.c = on ? 1 : 0;
      } else {
        [icon.c, icon.v] = spring(icon.c, icon.v, on ? 1 : 0, 170, 11, dt);
      }
      const [x, y] = ccAt;
      const vib = vibOf(icon);
      const k = 1 - icon.c;
      sx.strokeStyle = on ? RED : "rgba(255,255,255,.85)";
      sx.lineWidth = 2.2;
      curve(x - 10, y - 4.5, x + 10, y - 4.5, 0, k * 6.5 + vib + slack * 7);
      curve(
        x - 10,
        y + 4.5,
        x + 3 + 7 * k,
        y + 4.5,
        0,
        k * 5 - vib * 0.8 + slack * 7
      );
      pin(x - 10, y - 4.5);
      pin(x + 10, y - 4.5);
      pin(x - 10, y + 4.5);
      pin(x + 3 + 7 * k, y + 4.5);
    }
    // Fullscreen: a thread on four pins. It sags at rest and goes tight on hover.
    const fsAt = box(parts.fullscreenButton.current);
    if (fsAt) {
      const icon = ico.fs;
      const on = fsm.phase !== "idle" || s.isFullscreen;
      if (RM) {
        icon.c = icon.h;
      } else {
        [icon.c, icon.v] = spring(icon.c, icon.v, icon.h, 170, 10, dt);
      }
      const [x, y] = fsAt;
      const e = (on ? 5.5 : 7) + 2.5 * icon.c;
      const b = (1 - icon.c) * 2.8 + vibOf(icon) + slack * 5;
      sx.strokeStyle = on ? RED : "rgba(255,255,255,.9)";
      sx.lineWidth = 2;
      curve(x - e, y - e, x + e, y - e, 0, b);
      curve(x + e, y - e, x + e, y + e, -b, 0);
      curve(x + e, y + e, x - e, y + e, 0, -b);
      curve(x - e, y + e, x - e, y - e, b, 0);
      pin(x - e, y - e);
      pin(x + e, y - e);
      pin(x + e, y + e);
      pin(x - e, y + e);
    }
    sx.globalAlpha = 1;
  };

  /** The storyboard frame for a time, when the media provides a thumbnails track. */
  const spriteAt = (
    time: number
  ): {
    h: number;
    img: HTMLImageElement;
    w: number;
    x: number;
    y: number;
  } | null => {
    const track = s.thumbnailsTrack;
    const cues = track?.cues;
    if (!track || !cues?.length) {
      return null;
    }
    const cue =
      cues.find((c) => time >= c.startTime && time < c.endTime) ?? cues.at(-1);
    const [file, hash = ""] = (cue?.text ?? "").split("#");
    let url = file;
    try {
      url = new URL(file, track.src || getMedia()?.currentSrc || location.href)
        .href;
    } catch {
      // Keep the cue's own text as the address.
    }
    let img = sprites.get(url);
    if (!img) {
      img = new Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      sprites.set(url, img);
    }
    if (!(img.complete && img.naturalWidth)) {
      return null;
    }
    const m = /xywh=(\d+),(\d+),(\d+),(\d+)/.exec(hash);
    if (m) {
      return {
        h: Number(m[4]),
        img,
        w: Number(m[3]),
        x: Number(m[1]),
        y: Number(m[2]),
      };
    }
    return { h: img.naturalHeight, img, w: img.naturalWidth, x: 0, y: 0 };
  };

  const activeCueText = (): string => {
    if (!s.subtitlesShowing) {
      return "";
    }
    const tracks = getMedia()?.textTracks;
    if (!tracks) {
      return "";
    }
    for (const t of tracks) {
      if (
        t.mode === "showing" &&
        (t.kind === "subtitles" || t.kind === "captions")
      ) {
        const cues = t.activeCues;
        if (!cues?.length) {
          return "";
        }
        const lines: string[] = [];
        for (const cue of cues) {
          lines.push(
            String((cue as VTTCue).text ?? "").replaceAll(/<[^>]+>/g, "")
          );
        }
        return lines.join("\n").trim();
      }
    }
    return "";
  };

  const drawPreview = (
    at: (f: number) => Point,
    chapterAt: (u: number) => string
  ) => {
    const sprite = spriteAt(su * dur);
    const h = at(su);
    const tw = SIGNW();
    const th = sprite ? (tw * sprite.h) / sprite.w : 0;
    const dx = clamp(h[0], tw / 2 + 6, W - tw / 2 - 6) - h[0];
    const name = chapterAt(su);
    const label = name
      ? `${formatTime(su * dur)}  ${name}`
      : formatTime(su * dur);
    sx.save();
    sx.translate(h[0], h[1]);
    sx.rotate(swing);
    sx.scale(1 + pop * 0.5, 1 + pop * 0.5);
    sx.strokeStyle = "rgba(255,255,255,.85)";
    sx.lineWidth = 1;
    sx.beginPath();
    sx.moveTo(-3, 0);
    sx.lineTo(dx - tw * 0.32, 9);
    sx.moveTo(3, 0);
    sx.lineTo(dx + tw * 0.32, 9);
    sx.stroke();
    if (sprite) {
      sx.fillStyle = "rgba(0,0,0,.3)";
      sx.fillRect(dx - tw / 2 + 2, 12, tw, th);
      sx.fillStyle = "#fff";
      sx.fillRect(dx - tw / 2 - 2, 7, tw + 4, th + 4);
      sx.drawImage(
        sprite.img,
        sprite.x,
        sprite.y,
        sprite.w,
        sprite.h,
        dx - tw / 2,
        9,
        tw,
        th
      );
    }
    sx.font = `500 11px ${MONO}`;
    sx.textAlign = "center";
    sx.textBaseline = "top";
    const maxW = W * 0.6;
    let text = label;
    while (text.length > 6 && sx.measureText(text).width > maxW) {
      text = `${text.slice(0, -2).trimEnd()}…`;
    }
    const lw = sx.measureText(text).width;
    const ly = sprite ? th + 15 : 9;
    const lx = clamp(h[0] + dx, lw / 2 + 8, W - lw / 2 - 8) - h[0];
    sx.fillStyle = "rgba(8,10,16,.78)";
    sx.fillRect(lx - lw / 2 - 5, ly, lw + 10, 17);
    sx.fillStyle = "#fff";
    sx.fillText(text, lx, ly + 3);
    sx.restore();
  };

  const cordLabel = () => {
    if (muted) {
      return "MUTE";
    }
    return volumeFixed ? "SOUND" : `VOL ${Math.round(volume * 100)}`;
  };

  const drawCord = (): Point => {
    const cx0 = CORDX();
    const ex = cx0 + Math.sin(cordAng) * cordLen;
    const ey = Math.cos(cordAng) * cordLen;
    sx.globalAlpha = 0.35 + 0.65 * topA;
    sx.beginPath();
    sx.moveTo(cx0 + 2, 0);
    sx.lineTo(ex + 2, ey + 3);
    sx.strokeStyle = "rgba(0,0,0,.28)";
    sx.lineWidth = 3;
    sx.stroke();
    sx.beginPath();
    sx.moveTo(cx0, 0);
    sx.lineTo(ex, ey);
    sx.strokeStyle = muted ? "rgba(255,255,255,.7)" : RED;
    sx.lineWidth = 2.5;
    sx.stroke();
    sx.beginPath();
    sx.arc(ex, ey, volDrag ? 8 : 6, 0, 7);
    sx.fillStyle = muted ? "#fff" : RED;
    sx.fill();
    sx.beginPath();
    sx.arc(ex, ey, 1.8, 0, 7);
    sx.fillStyle = muted ? "#11151b" : "#fff";
    sx.fill();
    sx.globalAlpha = 1;
    return [ex, ey];
  };

  // The cord's label goes over the icons: with the cord short, on a small player, it reaches them.
  const drawCordLabel = ([ex, ey]: Point) => {
    const text = cordLabel();
    sx.font = `500 11px ${MONO}`;
    sx.textAlign = "right";
    sx.textBaseline = "middle";
    const lw = sx.measureText(text).width;
    sx.fillStyle = "rgba(8,10,16,.92)";
    sx.fillRect(ex - 16 - lw - 5, ey - 9, lw + 10, 18);
    sx.fillStyle = "#fff";
    sx.fillText(text, ex - 16, ey);
  };

  // Focused while playing, the play button shows a pause sign made of two strands.
  const drawPauseSign = () => {
    const c = box(parts.playButton.current);
    if (!c) {
      return;
    }
    const r = Math.min(W, H) * 0.07;
    sx.strokeStyle = RED;
    sx.lineWidth = 3;
    sx.lineCap = "round";
    for (const dx of [-r * 0.45, r * 0.45]) {
      sx.beginPath();
      sx.moveTo(c[0] + dx, c[1] - r);
      sx.lineTo(c[0] + dx, c[1] + r);
      sx.stroke();
      pin(c[0] + dx, c[1] - r);
      pin(c[0] + dx, c[1] + r);
    }
  };

  // ── text the DOM owns ──
  const syncText = (chapterName: string) => {
    const chapterEl = parts.chapter.current;
    if (chapterEl && chapterEl.textContent !== chapterName) {
      chapterEl.textContent = chapterName;
    }
    const captionsEl = parts.captions.current;
    const captionsText = captionsEl?.querySelector("span");
    if (!(captionsEl && captionsText)) {
      return;
    }
    const cue = activeCueText();
    if (cue === lastCue) {
      return;
    }
    lastCue = cue;
    captionsEl.hidden = !cue;
    if (cue) {
      captionsText.textContent = cue;
      delete captionsEl.dataset.in;
      // Reading the width restarts the writing animation for the new line.
      void captionsEl.offsetWidth;
      captionsEl.dataset.in = "";
    }
  };

  /** A jump that did not come from the pointer (arrow keys, number keys, another control). */
  const followJump = (tMedia: number, now: number, dt: number) => {
    if (!dur || dt <= 0 || drag || pendingTo >= 0 || glide?.bead) {
      return;
    }
    const target = glide ? glide.to * dur : lastMedia;
    if (Math.abs(tMedia - target) <= 1.2) {
      return;
    }
    // The preview slides along the thread to the new spot.
    if (RM) {
      disp = tMedia;
    } else {
      glide = { bead: false, from: disp / dur, t0: now, to: tMedia / dur };
      su = glide.from;
      lastSu = su;
    }
    signHold = now + 1.1;
  };

  const settleAway = (awake: boolean, now: number, dt: number) => {
    if (awake !== wasAwake) {
      wasAwake = awake;
      cordSprung = now;
      if (awake && !RM) {
        // The pins take the strain again.
        cordV += 1.6;
        kick(ico.cc, 2.4);
        kick(ico.fs, 2.4);
      }
    }
    if (RM) {
      gone = 0;
      goneV = 0;
      landed = true;
    } else {
      // Leaving is one pull, with no bounce to see; coming back overshoots and settles.
      [gone, goneV] = awake
        ? spring(gone, goneV, 0, 190, 17, dt)
        : spring(gone, goneV, 1.04, 170, 22, dt);
      if (!awake && gone > 0.9) {
        landed = false;
      }
      if (awake && !landed && gone < 0.04) {
        // Back on its pins, the thread rings.
        landed = true;
        pluck(0.7, 4);
      }
      if (awake && Math.abs(gone) < 0.0015 && Math.abs(goneV) < 0.02) {
        gone = 0;
        goneV = 0;
      }
    }
    // The time and the icons ride the same spring (skin.css).
    const goneNow = Math.round(gone * 500) / 500;
    if (goneNow !== goneShown) {
      goneShown = goneNow;
      container.style.setProperty("--rt-gone", String(goneNow));
    }
    uiA += ((awake ? 1 : 0) - uiA) * Math.min(1, dt * (awake ? 12 : 4));
    let shown = Math.round(uiA * 200) / 200;
    if (!RM || uiA > 0.996) {
      shown = 1;
    } else if (uiA < 0.004) {
      shown = 0;
    }
    if (shown !== shownA) {
      shownA = shown;
      canvas.style.opacity = String(shown);
    }
    container.toggleAttribute("data-rt-away", !awake);
  };

  const settleCord = (awake: boolean, now: number, dt: number) => {
    volumeFixed = s.volumeAvailability === "unsupported";
    // Away, the cord has run up out of the picture, knob and all.
    let cordT = CORD(volumeFixed ? 0.6 : volume);
    if (!(awake || RM)) {
      cordT = -20;
    } else if (muted) {
      cordT = CORD_MUTED;
    }
    if (RM) {
      // The cord takes its length at once and hangs still.
      cordLen = cordT;
      cordLenV = 0;
      cordAng = 0;
      cordV = 0;
      return;
    }
    if (!volDrag && now - cordSprung < 1.6) {
      // Let go or called back, it runs on a spring and bounces once at the end.
      [cordLen, cordLenV] = spring(cordLen, cordLenV, cordT, 170, 15, dt);
    } else {
      cordLen = cordLen
        ? cordLen + (cordT - cordLen) * Math.min(1, dt * 10)
        : cordT;
      cordLenV = 0;
    }
    [cordAng, cordV] = spring(cordAng, cordV, 0, 60, 4, dt);
    cordAng = clamp(cordAng, -0.7, 0.7);
  };

  const settlePreview = (
    tMedia: number,
    now: number,
    dt: number,
    active: boolean,
    sliderFocus: boolean
  ) => {
    if (glide) {
      const k = clamp((now - glide.t0) / 0.32, 0, 1);
      const gu = glide.from + (glide.to - glide.from) * (1 - (1 - k) ** 3);
      disp = gu * dur;
      if (!glide.bead) {
        su = gu;
      }
      if (k >= 1) {
        glide = null;
      }
    } else if (drag) {
      disp = pu * dur;
      su = pu;
    } else {
      disp = pendingTo >= 0 ? pendingTo : tMedia;
      const p0 = dur ? clamp(disp / dur, 0, 1) : 0;
      if (sliderFocus && !inZone) {
        su = p0;
      } else if (!active) {
        su = pu;
      } else if (now >= signHold || inZone) {
        su += (pu - su) * Math.min(1, dt * 22);
      }
    }
    [pop, popV] = spring(pop, popV, 0, 260, 14, dt);
    const vel = dt > 0 ? (su - lastSu) / dt : 0;
    lastSu = su;
    if (RM) {
      swing = 0;
      swingV = 0;
    } else {
      swingV +=
        (-70 * swing - 7 * swingV - (active ? clamp(vel, -3, 3) * 16 : 0)) * dt;
      swing = clamp(swing + swingV * dt, -0.45, 0.45);
    }
  };

  /** The thread's points, folded towards the play triangle as `morph` rises. */
  const threadPoints = (now: number, TR: number) => {
    const pad = PAD();
    const L = W - 2 * pad;
    let P: Point[] = [];
    let tri: Point[] | null = null;
    for (let i = 0; i <= N; i += 1) {
      P.push(linePoint(i / N, now));
    }
    if (morph > 0.002) {
      const uc = (W / 2 - TR * 0.6 - pad) / L;
      const Q: Point[] = [];
      for (let i = 0; i <= 40; i += 1) {
        Q.push(linePoint((uc * i) / 40, now));
      }
      const b0 = Q.at(-1) as Point;
      tri = [
        [b0[0], b0[1] - 2 * TR],
        [b0[0] + TR * 1.6, b0[1] - TR],
        [b0[0], b0[1]],
      ];
      Q.push(...tri);
      for (let i = 1; i <= 40; i += 1) {
        Q.push(linePoint(uc + ((1 - uc) * i) / 40, now));
      }
      const R = resample(Q, N);
      P = P.map((a, i) => [
        a[0] + (R[i][0] - a[0]) * morph,
        a[1] + (R[i][1] - a[1]) * morph,
      ]);
    }
    return { P, tri };
  };

  const render = (now: number, dt: number) => {
    if (!(W && H)) {
      return;
    }
    fNow = now;
    ready = true;
    if (dt > 0) {
      stretchStep(now, dt);
    }

    // ── read the player ──
    const media = getMedia();
    dur = s.duration > 0 && Number.isFinite(s.duration) ? s.duration : 0;
    playing = !s.paused;
    ({ muted, volume } = s);
    waiting = s.waiting && playing;
    const tMedia = media ? media.currentTime || 0 : s.currentTime || 0;
    if (lastMedia < 0) {
      lastMedia = tMedia;
      disp = tMedia;
    }
    followJump(tMedia, now, dt);
    lastMedia = tMedia;
    if (
      pendingTo >= 0 &&
      (Math.abs(tMedia - pendingTo) < 1 || now > pendingUntil)
    ) {
      pendingTo = -1;
    }

    // The slider's keyboard focus holds the preview on the thread, until the film is left alone.
    const sliderFocus = focused(parts.timeSlider.current) && !away();
    const volFocus = focused(parts.volumeSlider.current);
    const active =
      inZone || drag || Boolean(glide) || now < signHold || sliderFocus;
    // Start loading the storyboard early, so the first preview already has a picture.
    if (!sprites.size && s.thumbnailsTrack?.cues.length) {
      spriteAt(0);
    }
    const TR = Math.min(W, H) * 0.15;
    const morphT = playing || active ? 0 : 1;
    if (!active) {
      touchY = null;
    }
    let ybT = playing ? H * 0.9 : H * 0.46 + TR;
    if (active) {
      ybT = touchY ?? HOLD();
    }
    // Held by a finger the thread is tight, so the photo hangs as high as it can.
    const sagT = playing || touchY !== null ? 0 : 1;
    if (RM) {
      sag = sagT;
      morph = morphT;
      yb = ybT;
    } else {
      [sag, sagV] = spring(sag, sagV, sagT, 90, 9, dt);
      [morph, morphV] = spring(morph, morphV, morphT, 130, 13, dt);
      [yb, ybV] = spring(yb, ybV, ybT, 150, 19, dt);
      intro = Math.min(1, intro + dt / 1.1);
    }
    hov +=
      ((inZone && !drag && !pend && !glide ? 1 : 0) - hov) *
      Math.min(1, dt * 12);
    // On a small player the lifted thread reaches the top bar: the bar steps back until the finger lets go.
    const crowded = touchY !== null && touchY < 66;
    container.toggleAttribute("data-rt-lifted", crowded);
    // A narrow player has no room for caption lines and the hanging preview together (see skin.css).
    container.toggleAttribute(
      "data-rt-preview",
      dur > 0 && (inZone || drag || Boolean(glide) || now < signHold)
    );
    const topT = s.controlsVisible && !crowded ? 1 : 0;
    topA = RM ? topT : topA + (topT - topA) * Math.min(1, dt * (topT ? 10 : 5));
    // Left alone while the film plays (no pointer, tap or key for a while, or the pointer off the player), the
    // whole skin fades out with the time and the icons, and any of the three brings it back. It stays while it has
    // something to say or to do: buffering, a preview on the thread, the cord in hand, the stretch to fullscreen.
    const awake =
      !away() ||
      waiting ||
      active ||
      volDrag ||
      volHover ||
      volFocus ||
      intro < 1 ||
      (fsm.phase !== "idle" && fsm.phase !== "full");
    settleAway(awake, now, dt);
    settleCord(awake, now, dt);
    settlePreview(tMedia, now, dt, active, sliderFocus);

    const p = dur ? clamp(disp / dur, 0, 1) : 0;
    const chapters: [number, string][] = dur
      ? s.chaptersCues.map((c) => [c.startTime / dur, c.text])
      : [];
    const chapterAt = (u: number) => {
      let name = "";
      for (const [start, text] of chapters) {
        if (u >= start - 1e-6) {
          name = text;
        }
      }
      return name;
    };
    let bufU = p;
    for (const [start, end] of s.buffered) {
      if (dur && disp >= start - 0.5 && disp <= end + 0.5) {
        bufU = Math.max(bufU, end / dur);
      }
    }

    // ── the thread, and the triangle it folds into on pause ──
    const { P, tri } = threadPoints(now, TR);
    const at = (f: number): Point => {
      const x = clamp(f, 0, 1) * N;
      const i = Math.min(N - 1, Math.floor(x));
      const k = x - i;
      return [
        P[i][0] + (P[i + 1][0] - P[i][0]) * k,
        P[i][1] + (P[i + 1][1] - P[i][1]) * k,
      ];
    };
    const end = intro;
    const mc = clamp(morph, 0, 1);
    const bold = clamp(
      Math.max(hov, morph, drag ? 1 : 0, playing ? 0 : 1),
      0,
      1
    );
    const stroke = (
      f0: number,
      f1: number,
      style: string,
      w: number,
      oy: number
    ) => {
      if (f1 <= f0) {
        return;
      }
      sx.beginPath();
      let pt = at(f0);
      sx.moveTo(pt[0], pt[1] + oy);
      for (let i = Math.ceil(f0 * N); i < f1 * N; i += 1) {
        sx.lineTo(P[i][0], P[i][1] + oy);
      }
      pt = at(f1);
      sx.lineTo(pt[0], pt[1] + oy);
      sx.strokeStyle = style;
      sx.lineWidth = w;
      sx.stroke();
    };

    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.clearRect(0, 0, W, H);
    sx.lineCap = "round";
    sx.lineJoin = "round";
    if (morph > 0.01) {
      sx.fillStyle = `rgba(8,10,16,${(0.3 * mc).toFixed(3)})`;
      sx.fillRect(0, 0, W, H);
    }
    if (tri && morph > 0.6 && end >= 1) {
      sx.beginPath();
      sx.moveTo(tri[0][0], tri[0][1]);
      sx.lineTo(tri[1][0], tri[1][1]);
      sx.lineTo(tri[2][0], tri[2][1]);
      sx.closePath();
      sx.fillStyle = `rgba(255,255,255,${(0.16 * clamp((morph - 0.6) / 0.4, 0, 1)).toFixed(3)})`;
      sx.fill();
    }
    stroke(0, end, "rgba(0,0,0,.28)", 2.5 + bold * 1.5, 3);
    stroke(0, end, "rgba(8,10,16,.38)", 4.5 + bold * 2, 0);
    // Not yet buffered is fainter than buffered; played is red.
    stroke(
      Math.min(bufU, end),
      end,
      `rgba(255,255,255,${(0.3 + 0.65 * mc).toFixed(2)})`,
      1.5 + bold * 1.2,
      0
    );
    stroke(
      Math.min(p, end),
      Math.min(bufU, end),
      `rgba(255,255,255,${(0.62 + 0.33 * mc).toFixed(2)})`,
      1.5 + bold * 1.2,
      0
    );
    stroke(0, Math.min(p, end), RED, 2 + bold * 1.5, 0);
    if (end >= 1) {
      sx.fillStyle = "#fff";
      for (const u of [0, 1]) {
        const pt = at(u);
        sx.beginPath();
        sx.arc(pt[0], pt[1], 2.5, 0, 7);
        sx.fill();
      }
      // Chapters are knots.
      for (const [start] of chapters) {
        if (start > 0.001) {
          const pt = at(start);
          sx.beginPath();
          sx.arc(pt[0], pt[1], 3 + bold, 0, 7);
          sx.fillStyle = start <= p ? RED : "#fff";
          sx.fill();
        }
      }
      const b = at(p);
      sx.beginPath();
      sx.arc(b[0], b[1], drag ? 9 : 4.5 + bold * 2 + hov * 1.5, 0, 7);
      sx.fillStyle = RED;
      sx.fill();
      sx.beginPath();
      sx.arc(b[0], b[1], 1.6 + bold * 0.6, 0, 7);
      sx.fillStyle = "#fff";
      sx.fill();
      // With reduced motion no bump runs along the thread, so a still ring around the bead says it is buffering.
      if (waiting && RM) {
        sx.beginPath();
        sx.arc(b[0], b[1], 10, 0, 7);
        sx.strokeStyle = "#fff";
        sx.lineWidth = 1.5;
        sx.stroke();
      }
    }

    // ── the preview, hanging from the thread like a photo on a clothesline ──
    if (active && end >= 1 && dur) {
      drawPreview(at, chapterAt);
    }

    // ── the volume pull cord ──
    const knob = drawCord();
    drawIcons(now, dt);
    if (volHover || volDrag || volFocus) {
      drawCordLabel(knob);
    }
    sx.textAlign = "left";

    // The mute toggle rides on the cord's knob, the volume slider hangs along the cord and the time slider lies
    // along the thread, so their focus rings frame what the canvas draws.
    const muteBtn = parts.muteButton.current;
    if (muteBtn) {
      muteBtn.style.top = `${Math.round(knob[1])}px`;
      muteBtn.style.left = `${Math.round(knob[0])}px`;
    }
    const volEl = parts.volumeSlider.current;
    if (volEl) {
      volEl.style.left = `${Math.round(CORDX())}px`;
      volEl.style.height = `${Math.round(Math.max(0, cordLen - 10))}px`;
    }
    const sliderEl = parts.timeSlider.current;
    if (sliderEl) {
      sliderEl.style.top = `${Math.round(yb - 24)}px`;
      sliderEl.style.bottom = "auto";
      sliderEl.style.height = "48px";
    }
    if (
      playing &&
      focused(parts.playButton.current) &&
      gone < 0.5 &&
      uiA > 0.5
    ) {
      drawPauseSign();
    }
    syncText(chapterAt(p));
  };

  const size = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    const style = getComputedStyle(container);
    RED = style.getPropertyValue("--rt-thread").trim() || RED;
    MONO = style.getPropertyValue("--rt-mono").trim() || MONO;
    const cw = Math.round(W * dpr);
    const ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
      // Resizing clears the canvas after this frame's draw, so paint again before the browser does.
      if (ready) {
        render(fNow, 0);
      }
    }
    if (!yb) {
      yb = H * 0.6;
    }
  };
  const resizeObserver = new ResizeObserver(size);
  resizeObserver.observe(canvas);
  signal.addEventListener("abort", () => resizeObserver.disconnect());
  size();

  let last = performance.now();
  let raf = 0;
  const frame = (n: number) => {
    if (signal.aborted) {
      return;
    }
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    render(n / 1000, dt);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  return {
    hoverIcon: (icon, hovered) => {
      const target = icon === "captions" ? ico.cc : ico.fs;
      target.h = hovered ? 1 : 0;
      if (hovered) {
        kick(target, 2.2);
      }
    },
    restyle: size,
    toggleFullscreen,
  };
};
