"use client";

/*
 * FIELD — position pill: tape counter, ±10 keys, volume key + thumb-wheel
 * (SPEC §6, Figma 178:886 / 180:629)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: UI SDK toggle, buttons and slider driven by the Video.js store.
 *
 * Opens in place inside the left pill, at the volume key. Tap the key = mute.
 * Hold ≥250 ms, hover 400 ms or ↑/↓ = open. Click anywhere on the wheel to
 * jump to that level, drag sideways to roll it, scroll, ↑/↓ (±1),
 * PageUp/PageDown (±3), Home/End. The ribs roll one rib per detent.
 * Closes 1.5 s after the last input, 600 ms after the pointer leaves the pill,
 * on Esc, or on a click outside.
 */
import { Button } from "@ui-sdk/react/button";
import { Slider, SliderControl, SliderThumb } from "@ui-sdk/react/slider";
import { Toggle } from "@ui-sdk/react/toggle";
import { useHotkey } from "@videojs/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

import { formatShort, TapeCounter } from "./counter";
import { prefersReducedMotion, useFieldContext } from "./context";
import { KeyTip } from "./keys";
import { useField } from "./player";

const STEPS = 10;
const HOLD_MS = 250;
const HOVER_MS = 400;
const IDLE_CLOSE_MS = 1500;
const LEAVE_CLOSE_MS = 600;
const NUMBER_LINGER_MS = 600;
const SLIDE_MS = 220;
const DETENT_PX = 24;
const RIBS = 26;
// Figma: 12 ribs from the centre reach ~83°.
const RIB_STEP = (83 / 12) * (Math.PI / 180);
const ROLL_MS = 120;
const SEEK_SECONDS = 10;
const IOS_HINT = "field:ios-volume-hint";
const RIB_IDS = Array.from({ length: RIBS }, (_, rib) => `rib-${rib}`);
const DETENT_IDS = Array.from({ length: STEPS }, (_, step) => `detent-${step}`);

/** iPhone / iPad (incl. iPadOS that reports as a Mac): media volume is fixed by the side buttons. */
const isIOS = () => {
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  );
};

const clampLevel = (level: number) =>
  Math.max(0, Math.min(STEPS, Math.round(level)));

type WheelPhase = "closed" | "open" | "closing";

export interface PositionPillProps {
  counter: string;
  /** The counter rolls its digits (while scrubbing). */
  roll: boolean;
}

export const PositionPill = ({ counter, roll }: PositionPillProps) => {
  const field = useFieldContext();
  const { lock, sounds, showBubble, hideBubble, lastInput, announce } = field;
  const { muted, volume, setMuted, setVolume, availability } = useField(
    (s) => ({
      availability: s.volumeAvailability,
      muted: s.muted,
      setMuted: s.setMuted,
      setVolume: s.setVolume,
      volume: s.volume,
    })
  );
  const time = useField((s) => ({
    currentTime: s.currentTime,
    duration: s.duration,
    seek: s.seek,
  }));
  const level = muted ? 0 : clampLevel(volume * STEPS);
  const levelRef = useRef(level);
  levelRef.current = level;

  const [canSetVolume, setCanSetVolume] = useState(true);
  useEffect(() => {
    setCanSetVolume(availability !== "unsupported" && !isIOS());
  }, [availability]);

  const pillRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const forwardRef = useRef<HTMLButtonElement>(null);
  const ribsRef = useRef<HTMLDivElement>(null);

  const [phase, setPhaseState] = useState<WheelPhase>("closed");
  const phaseRef = useRef<WheelPhase>("closed");
  const setPhase = (next: WheelPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  };
  const [showNumber, setShowNumber] = useState(false);
  const [sink, setSink] = useState(false);

  const timers = useRef({ close: 0, closing: 0, hold: 0, hover: 0, linger: 0 });
  const dragging = useRef(false);
  const held = useRef(false);
  const hold = useRef({ level: 0, x: 0 });
  const lastPointer = useRef("");

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of Object.values(pending)) {
        window.clearTimeout(id);
      }
    };
  }, []);

  /* ---------- Ribs: spaced like a cylinder; `drum` is the rotation in detents ---------- */
  const drum = useRef({ frame: 0, phase: level });
  const drawRibs = useCallback(() => {
    const ribs = ribsRef.current?.children;
    if (!ribs) {
      return;
    }
    const frac = drum.current.phase - Math.floor(drum.current.phase);
    for (const [i, rib] of [...ribs].entries()) {
      const a = (i - 13 + frac) * RIB_STEP;
      const visible = Math.abs(a) < Math.PI / 2;
      const { style } = rib as HTMLElement;
      style.opacity = visible ? String(0.3 + 0.4 * Math.cos(a)) : "0";
      style.left = `calc(50% + ${Math.sin(a).toFixed(4)} * (50% - 5px) - 0.75px)`;
    }
  }, []);
  /** Roll the drum to `target` so every detent visibly moves the ribs by one. */
  const rollTo = (target: number) => {
    cancelAnimationFrame(drum.current.frame);
    if (prefersReducedMotion()) {
      drum.current = { frame: 0, phase: target };
      drawRibs();
      return;
    }
    const from = drum.current.phase;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ROLL_MS);
      drum.current.phase = from + (target - from) * (1 - (1 - k) ** 3);
      drawRibs();
      drum.current.frame = k < 1 ? requestAnimationFrame(tick) : 0;
    };
    drum.current.frame = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(drum.current.frame), []);
  // A level set elsewhere (M, the menu, another tab) moves the drum too.
  useLayoutEffect(() => {
    if (!dragging.current && !drum.current.frame) {
      drum.current.phase = level;
    }
    drawRibs();
  }, [drawRibs, level, phase]);

  /* ---------- Open / close ---------- */
  const close = () => {
    window.clearTimeout(timers.current.close);
    if (phaseRef.current !== "open") {
      return;
    }
    dragging.current = false;
    const hadFocus = pillRef.current
      ?.querySelector(".field-wheel")
      ?.contains(document.activeElement);
    setPhase("closing");
    timers.current.closing = window.setTimeout(
      () => {
        setPhase("closed");
        if (hadFocus) {
          keyRef.current?.focus();
        }
        lock("wheel", false);
        timers.current.linger = window.setTimeout(
          () => setShowNumber(false),
          NUMBER_LINGER_MS
        );
      },
      prefersReducedMotion() ? 0 : SLIDE_MS
    );
  };
  const closeIn = (ms: number) => {
    window.clearTimeout(timers.current.close);
    timers.current.close = window.setTimeout(() => {
      if (dragging.current) {
        closeIn(IDLE_CLOSE_MS);
      } else {
        close();
      }
    }, ms);
  };
  /** Any input on the wheel keeps it open for another 1.5 s. */
  const touch = () => {
    if (phaseRef.current === "open") {
      closeIn(IDLE_CLOSE_MS);
    }
  };
  const open = () => {
    if (!canSetVolume) {
      return;
    }
    window.clearTimeout(timers.current.linger);
    window.clearTimeout(timers.current.closing);
    if (phaseRef.current !== "open") {
      setPhase("open");
      setShowNumber(true);
      lock("wheel", true);
    }
    closeIn(IDLE_CLOSE_MS);
  };

  /* ---------- Setting the level, one step at a time ---------- */
  const setLevel = (next: number) => {
    const l = clampLevel(next);
    touch();
    if (l === levelRef.current) {
      return;
    }
    levelRef.current = l;
    setVolume(l / STEPS);
    setMuted(l === 0);
    rollTo(l);
    sounds.play("detent");
    // 1-frame key sink per detent.
    setSink(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setSink(false)));
    if ("vibrate" in navigator && /Android/i.test(navigator.userAgent)) {
      navigator.vibrate(8);
    }
  };
  const step = (delta: number) => {
    open();
    if (canSetVolume) {
      setLevel(levelRef.current + delta);
      announce(`Volume ${clampLevel(levelRef.current)} of ${STEPS}`);
    }
  };

  /* ---------- Root attributes the stylesheet reads ---------- */
  useEffect(() => {
    const root = field.root.current;
    if (!root) {
      return;
    }
    root.toggleAttribute("data-field-wheel", phase !== "closed");
    root.toggleAttribute("data-field-wheel-closing", phase === "closing");
    root.toggleAttribute("data-field-vol-number", showNumber);
    root.toggleAttribute("data-field-vol-zero", level === 0);
    root.toggleAttribute("data-field-no-volume", !canSetVolume);
  }, [canSetVolume, field.root, level, phase, showNumber]);
  useEffect(() => () => lock("wheel", false), [lock]);

  /* ---------- Click outside closes ---------- */
  useEffect(() => {
    if (phase !== "open") {
      return;
    }
    const outside = (event: PointerEvent) => {
      if (!pillRef.current?.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });

  /* ---------- Scroll on the key or the wheel ---------- */
  const wheelAcc = useRef(0);
  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      const target = event.target as Element;
      if (
        phaseRef.current !== "open" ||
        !target.closest(".field-vol, .field-wheel")
      ) {
        return;
      }
      event.preventDefault();
      const d =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : -event.deltaY;
      wheelAcc.current += event.deltaMode === 1 ? d * 16 : d;
      while (Math.abs(wheelAcc.current) >= 40) {
        const sign = Math.sign(wheelAcc.current);
        step(sign);
        wheelAcc.current -= sign * 40;
      }
    };
    pill.addEventListener("wheel", onWheel, { passive: false });
    return () => pill.removeEventListener("wheel", onWheel);
  });

  /* ---------- Mute bubble (state 06) ---------- */
  const wasMuted = useRef(muted || volume === 0);
  useEffect(() => {
    const nowMuted = muted || volume === 0;
    if (
      nowMuted &&
      !wasMuted.current &&
      performance.now() - lastInput() < 600 &&
      phaseRef.current === "closed" &&
      canSetVolume
    ) {
      showBubble(keyRef.current, "Muted · tap to unmute");
    }
    if (!nowMuted && wasMuted.current) {
      hideBubble();
    }
    wasMuted.current = nowMuted;
  }, [canSetVolume, hideBubble, lastInput, muted, showBubble, volume]);

  /* ---------- Seek keys + J / L / ← / → (state 04) ---------- */
  const seekBy = async (direction: 1 | -1) => {
    const end = Number.isFinite(time.duration) ? time.duration : Infinity;
    const to = Math.max(
      0,
      Math.min(end, time.currentTime + direction * SEEK_SECONDS)
    );
    const text = `${direction > 0 ? "+" : "−"}10s → ${formatShort(to)}`;
    showBubble(direction > 0 ? forwardRef.current : backRef.current, text);
    announce(text);
    try {
      await time.seek(to);
    } catch {
      // A newer seek or a source change won.
    }
  };
  useHotkey({
    action: "seekStep",
    keys: "ArrowRight",
    onActivate: () => seekBy(1),
    value: SEEK_SECONDS,
  });
  useHotkey({
    action: "seekStep",
    keys: "l",
    onActivate: () => seekBy(1),
    value: SEEK_SECONDS,
  });
  useHotkey({
    action: "seekStep",
    keys: "ArrowLeft",
    onActivate: () => seekBy(-1),
    value: -SEEK_SECONDS,
  });
  useHotkey({
    action: "seekStep",
    keys: "j",
    onActivate: () => seekBy(-1),
    value: -SEEK_SECONDS,
  });
  useHotkey({ keys: "ArrowUp", onActivate: () => step(1) });
  useHotkey({ keys: "ArrowDown", onActivate: () => step(-1) });

  /* ---------- Mute ---------- */
  const toggleMuted = (next: boolean) => {
    setMuted(next);
    if (!next && volume === 0) {
      setVolume(0.5);
    }
    announce(next ? "Muted" : "Unmuted");
  };
  useHotkey({
    action: "toggleMuted",
    keys: "m",
    onActivate: () => toggleMuted(!(muted || volume === 0)),
  });

  /* ---------- Key: tap = mute, hold = open (then slide onto the wheel) ---------- */
  const onKeyPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    lastPointer.current = event.pointerType;
    hold.current = { level: levelRef.current, x: event.clientX };
    // Touch: a tap opens instead (below).
    if (event.button !== 0 || event.pointerType === "touch" || !canSetVolume) {
      return;
    }
    held.current = false;
    window.clearTimeout(timers.current.hold);
    const { currentTarget, pointerId } = event;
    timers.current.hold = window.setTimeout(() => {
      held.current = true;
      open();
      currentTarget.setPointerCapture?.(pointerId);
    }, HOLD_MS);
  };
  const onKeyPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (held.current) {
      setLevel(hold.current.level + (event.clientX - hold.current.x) / DETENT_PX);
    }
  };
  const onKeyRelease = () => {
    window.clearTimeout(timers.current.hold);
    if (held.current) {
      touch();
    }
  };
  // A hold must not also toggle mute. Touch: the first tap opens the wheel;
  // a tap while it is open mutes / unmutes.
  const onKeyClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!canSetVolume) {
      showIosHint();
      return;
    }
    const isTouch =
      lastPointer.current === "touch" ||
      (lastPointer.current === "" &&
        matchMedia("(pointer: coarse)").matches);
    if (held.current || (isTouch && phaseRef.current !== "open")) {
      event.preventDefault();
      held.current = false;
      if (isTouch) {
        open();
      }
    } else if (isTouch) {
      closeIn(IDLE_CLOSE_MS);
    }
  };
  // iOS can't set media volume from script: the first tap explains, once, where volume lives.
  const showIosHint = () => {
    let seen = false;
    try {
      seen = localStorage.getItem(IOS_HINT) === "1";
      localStorage.setItem(IOS_HINT, "1");
    } catch {
      // Private mode: show it this once.
    }
    if (!seen) {
      showBubble(keyRef.current, "Use your side buttons for volume", {
        ms: 2600,
      });
    }
  };

  /* ---------- Hover: 400 ms on the key opens; leaving the pill closes after 600 ms ---------- */
  const onKeyPointerEnter = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse") {
      timers.current.hover = window.setTimeout(open, HOVER_MS);
    }
  };
  const onKeyPointerLeave = () => window.clearTimeout(timers.current.hover);
  const onPillPointerLeave = (event: ReactPointerEvent) => {
    window.clearTimeout(timers.current.hover);
    if (
      phaseRef.current === "open" &&
      !dragging.current &&
      event.pointerType === "mouse"
    ) {
      closeIn(LEAVE_CLOSE_MS);
    }
  };
  const onPillPointerMove = (event: ReactPointerEvent) => {
    if (
      event.pointerType === "mouse" &&
      (event.target as Element).closest(".field-wheel")
    ) {
      touch();
    }
  };
  const onPillKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && phaseRef.current === "open") {
      event.stopPropagation();
      close();
    }
  };

  const pressed = muted || volume === 0;
  const { bubble } = field;

  return (
    <div
      aria-label="Position and volume"
      className="field-pill field-pill-left"
      onKeyDown={onPillKeyDown}
      onPointerLeave={onPillPointerLeave}
      onPointerMove={onPillPointerMove}
      ref={pillRef}
      role="group"
    >
      <span
        aria-hidden="true"
        className="field-keybubble"
        data-show={bubble ? "" : undefined}
        hidden={!bubble}
        key={bubble?.id}
        style={bubble ? { left: bubble.left } : undefined}
      >
        {bubble?.text}
      </span>
      <TapeCounter roll={roll} text={counter} />
      <KeyTip
        label="Back 10 seconds"
        shortcut="j"
        trigger={
          <Button
            className="field-key field-seek"
            data-seconds="-10"
            onClick={() => seekBy(-1)}
            ref={backRef}
          />
        }
      >
        −10
      </KeyTip>
      <KeyTip
        label={pressed ? "Unmute" : "Mute"}
        shortcut="m"
        trigger={
          <Toggle
            className="field-key field-key-icon field-vol"
            data-field-sink={sink ? "" : undefined}
            onClick={onKeyClick}
            onPointerCancel={onKeyRelease}
            onPointerDown={onKeyPointerDown}
            onPointerEnter={onKeyPointerEnter}
            onPointerLeave={onKeyPointerLeave}
            onPointerMove={onKeyPointerMove}
            onPointerUp={onKeyRelease}
            onPressedChange={toggleMuted}
            pressed={pressed}
            ref={keyRef}
          />
        }
      >
        <span className="field-icon" data-icon="volume" />
        <span aria-hidden="true" className="field-vol-num">
          {level}
        </span>
      </KeyTip>
      {phase === "closed" ? null : (
        <Slider<number>
          className="field-wheel"
          format={(value) => `Volume ${value} of ${STEPS}`}
          largeStep={3}
          max={STEPS}
          min={0}
          onValueChange={(next, details) => {
            if (details.reason === "drag" || details.reason === "track-press") {
              dragging.current = true;
            }
            setLevel(next);
          }}
          onValueCommit={() => {
            dragging.current = false;
            touch();
          }}
          step={1}
          style={{ "--field-vol": level } as React.CSSProperties}
          value={level}
        >
          <SliderControl className="field-wheel-control">
            <div className="field-wheel-slot">
              <div className="field-wheel-drum" />
              <div className="field-wheel-ribs" ref={ribsRef}>
                {RIB_IDS.map((id) => (
                  <i key={id} />
                ))}
              </div>
            </div>
            <div className="field-wheel-index" />
            <div aria-hidden="true" className="field-wheel-detents">
              {DETENT_IDS.map((id) => (
                <i key={id} />
              ))}
            </div>
            <SliderThumb aria-label="Volume" className="field-wheel-thumb" />
          </SliderControl>
        </Slider>
      )}
      <KeyTip
        label="Forward 10 seconds"
        shortcut="l"
        trigger={
          <Button
            className="field-key field-seek"
            data-seconds="10"
            onClick={() => seekBy(1)}
            ref={forwardRef}
          />
        }
      >
        +10
      </KeyTip>
    </div>
  );
};
