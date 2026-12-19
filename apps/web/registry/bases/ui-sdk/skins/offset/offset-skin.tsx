"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import type { SliderValueChangeDetails } from "@ui-sdk/react/slider";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import {
  Container,
  selectBuffer,
  selectControls,
  selectError,
  selectFullscreen,
  selectPlayback,
  selectTime,
  selectVolume,
} from "@videojs/react";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  RefObject,
} from "react";

import { CoreHotkey, CoreStatusAnnouncer } from "../lib/core-behaviors";

import { usePlayer } from "./player";
import { captureReference } from "./reference-media";

import "./offset.css";

type CompareMode = "wipe" | "split" | "ghost";
/** Public names of the comparison views: Wipe, Duo, and Onion. */
export type OffsetCompareMode = "wipe" | "duo" | "onion";
export interface OffsetSkinProps {
  children: ReactNode;
  source: string;
  mediaRef: RefObject<HTMLVideoElement | null>;
  style?: CSSProperties;
  /** Comparison view shown once a reference is pinned. Defaults to `wipe`. */
  initialMode?: OffsetCompareMode;
  /** Pins a reference at this time, in seconds, on mount and whenever `source` changes. */
  initialReference?: number;
}

const compareModes: Record<OffsetCompareMode, CompareMode> = {
  duo: "split",
  onion: "ghost",
  wipe: "wipe",
};
const modeLabels: Record<CompareMode, string> = {
  ghost: "Onion",
  split: "Duo",
  wipe: "Wipe",
};
const modeOrder: CompareMode[] = ["wipe", "split", "ghost"];

const WIPE_MIN = 8;
const WIPE_MAX = 92;
/** Seconds the arrow keys move the playhead. */
const SEEK_STEP = 5;
/** How often a drag seeks the media while the thumb moves, in milliseconds. */
const SCRUB_INTERVAL = 150;
/** Text fields keep R and Escape; sliders and buttons do not. */
const TEXT_ENTRY =
  'input:not([type="range"]), textarea, select, [contenteditable]:not([contenteditable="false"])';
const ARROWS: Record<string, 1 | -1> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};
const MEDIA_ERRORS: Record<number, string> = {
  1: "You stopped media playback before it finished.",
  2: "This media could not be loaded due to a network or server issue.",
  3: "This media could not be played. It may be corrupted, or your browser may not support its format.",
  4: "This media could not be loaded. It may be unavailable, or your browser may not support its format.",
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const formatClock = (seconds: number, millis = false) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = String(whole % 60).padStart(2, "0");
  const base =
    hours > 0
      ? `${hours}:${String(mins).padStart(2, "0")}:${secs}`
      : `${mins}:${secs}`;
  if (!millis) {
    return base;
  }
  const ms = Math.floor(seconds * 1000 + 1e-7) % 1000;
  return `${base}.${String(ms).padStart(3, "0")}`;
};

/** Runs a player request whose rejection (blocked autoplay, denied fullscreen) needs no handling. */
const attempt = async (request: () => Promise<unknown>) => {
  try {
    await request();
  } catch {
    // The control stays usable; the viewer can try again.
  }
};

type IconName =
  | "play"
  | "pause"
  | "volume"
  | "muted"
  | "expand"
  | "collapse"
  | "pin"
  | "close";

const iconPaths: Record<IconName, ReactNode> = {
  close: <path d="m6 6 12 12M18 6 6 18" />,
  collapse: <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />,
  expand: <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M21 16v5h-5" />,
  muted: <path d="M5 10v4h4l5 4V6L9 10H5zM18 9l4 6M22 9l-4 6" />,
  pause: <path d="M8 5v14M16 5v14" />,
  pin: <path d="m14 4 6 6-3 1-4 4-1 5-2-2-2-2-2-2 5-1 4-4 1-3zM6 18l-3 3" />,
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />,
  volume: <path d="M5 10v4h4l5 4V6L9 10H5zM17 9a4 4 0 0 1 0 6" />,
};

const Icon = ({ name }: { name: IconName }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height={18}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.8}
    viewBox="0 0 24 24"
    width={18}
  >
    {iconPaths[name]}
  </svg>
);

const ModeGlyph = ({ mode }: { mode: CompareMode }) => (
  <span aria-hidden="true" className={`mode-glyph mode-glyph-${mode}`}>
    <i />
    <b />
  </span>
);

interface FloatingRangeProps {
  className: string;
  label: string;
  "aria-label": string;
  min: number;
  max: number;
  value: number;
  onValueChange: (value: number) => void;
}

/** A labelled percent slider floating over the stage: the wipe position or the reference opacity. */
const FloatingRange = ({
  className,
  label,
  "aria-label": ariaLabel,
  min,
  max,
  value,
  onValueChange,
}: FloatingRangeProps) => (
  <div className={`offset-floating-range ${className}`}>
    <span aria-hidden="true">{label}</span>
    <Slider<number>
      className="offset-range"
      format={(percent) => `${Math.round(percent)}%`}
      largeStep={5}
      max={max}
      min={min}
      onValueChange={onValueChange}
      step={1}
      value={value}
    >
      <SliderControl className="offset-range-control">
        <SliderTrack className="offset-range-track">
          <SliderIndicator className="offset-range-fill" />
        </SliderTrack>
        <SliderThumb aria-label={ariaLabel} className="offset-range-thumb" />
      </SliderControl>
    </Slider>
    <output aria-hidden="true">{Math.round(value)}%</output>
  </div>
);

/** The live playback position, with buffered range and a hover time preview. */
const TimeSlider = () => {
  const time = usePlayer(selectTime);
  const buffer = usePlayer(selectBuffer);
  // The value a drag or key holds until the media has seeked there, so the
  // thumb never jumps back to the old playhead mid-interaction.
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<number | null>(null);
  const request = useRef(0);
  const lastScrub = useRef(0);

  const duration = time?.duration ?? Number.NaN;
  const seekable = Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const currentTime = seekable ? clamp(time?.currentTime ?? 0, 0, max) : 0;
  const value = held ?? currentTime;
  const seek = time?.seek;

  const seekTo = async (target: number) => {
    if (!seek) {
      return;
    }
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await attempt(() => seek(target));
    if (id === request.current) {
      setHeld(null);
    }
  };

  const handleValueChange = (
    next: number,
    details: SliderValueChangeDetails
  ) => {
    setHeld(next);
    if (details.reason === "drag" && seek) {
      const now = performance.now();
      if (now - lastScrub.current >= SCRUB_INTERVAL) {
        lastScrub.current = now;
        attempt(() => seek(next));
      }
    }
  };

  // Plain arrows move five seconds. The slider's own steps stay fine-grained
  // so a drag lands anywhere; Page Up/Down and Shift+arrows use `largeStep`.
  const handleKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const direction = ARROWS[event.key];
    if (
      !seekable ||
      !direction ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    seekTo(clamp(value + SEEK_STEP * direction, 0, max));
  };

  const bufferedEnd = seekable
    ? (buffer?.buffered.find(
        ([start, end]) => start <= currentTime && currentTime <= end
      )?.[1] ?? 0)
    : 0;

  return (
    <Slider<number>
      aria-label="Live playback position"
      className="offset-time-slider"
      disabled={!seekable}
      format={(seconds) =>
        `${formatClock(seconds)} of ${formatClock(duration)}`
      }
      largeStep={10}
      max={max}
      min={0}
      onKeyDownCapture={handleKeyDownCapture}
      onValueChange={handleValueChange}
      onValueCommit={seekTo}
      step={0.01}
      value={value}
    >
      <SliderControl
        className="offset-time-control"
        onPointerLeave={() => setPointer(null)}
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          setPointer(
            clamp((event.clientX - bounds.left) / bounds.width || 0, 0, 1)
          );
        }}
      >
        <SliderTrack className="offset-time-track">
          <div
            aria-hidden="true"
            className="offset-time-buffer"
            style={{ width: `${(bufferedEnd / max) * 100}%` }}
          />
          <SliderIndicator className="offset-time-fill" />
        </SliderTrack>
        <SliderThumb
          aria-label="Live playback position"
          className="offset-time-thumb"
        />
      </SliderControl>
      {seekable && pointer !== null && (
        <div
          aria-hidden="true"
          className="offset-time-preview"
          style={{ left: `${pointer * 100}%` }}
        >
          {formatClock(pointer * duration)}
        </div>
      )}
    </Slider>
  );
};

const PlayButton = () => {
  const playback = usePlayer(selectPlayback);
  const paused = playback?.paused ?? true;
  return (
    <Button
      aria-label={paused ? "Play" : "Pause"}
      className="offset-icon-control offset-play"
      onClick={() => {
        if (!playback) {
          return;
        }
        if (paused) {
          attempt(() => playback.play());
        } else {
          playback.pause();
        }
      }}
    >
      <Icon name={paused ? "play" : "pause"} />
    </Button>
  );
};

const MuteToggle = () => {
  const volume = usePlayer(selectVolume);
  const silent = !volume || volume.muted || volume.volume === 0;
  return (
    <Toggle
      aria-label="Mute"
      className="offset-icon-control"
      disabled={!volume}
      onPressedChange={(pressed) => {
        if (!volume) {
          return;
        }
        volume.setMuted(pressed);
        if (!pressed && volume.volume === 0) {
          volume.setVolume(0.5);
        }
      }}
      pressed={silent}
    >
      <Icon name={silent ? "muted" : "volume"} />
    </Toggle>
  );
};

const FullscreenButton = () => {
  const fullscreen = usePlayer(selectFullscreen);
  const active = fullscreen?.isFullscreen ?? false;
  return (
    <Button
      aria-label={active ? "Exit fullscreen" : "Enter fullscreen"}
      className="offset-icon-control"
      disabled={
        !fullscreen || fullscreen.fullscreenAvailability === "unsupported"
      }
      onClick={() => {
        if (!fullscreen) {
          return;
        }
        attempt(() =>
          active ? fullscreen.exitFullscreen() : fullscreen.requestFullscreen()
        );
      }}
    >
      <Icon name={active ? "collapse" : "expand"} />
    </Button>
  );
};

const TimeReadout = () => {
  const time = usePlayer(selectTime);
  return (
    <div className="offset-time-readout">
      <span>{formatClock(time?.currentTime ?? 0)}</span>
      <span aria-hidden="true">/</span>
      <span>{formatClock(time?.duration ?? 0)}</span>
    </div>
  );
};

/** The media error, shown inside the player so it stays visible in fullscreen. */
const ErrorDialog = () => {
  const state = usePlayer(selectError);
  const error = state?.error ?? null;
  return (
    <Dialog
      modal="trap-focus"
      onOpenChange={(open) => {
        if (!open) {
          state?.dismissError();
        }
      }}
      open={error !== null}
    >
      <DialogBackdrop className="offset-error-backdrop" />
      <DialogContent className="offset-error" inline>
        <DialogTitle className="offset-error-title">
          Something went wrong.
        </DialogTitle>
        <DialogDescription className="offset-error-description">
          {error
            ? (MEDIA_ERRORS[error.code] ??
              (error.message || "An unexpected error occurred."))
            : ""}
        </DialogDescription>
        <DialogClose className="offset-error-close">Dismiss</DialogClose>
      </DialogContent>
    </Dialog>
  );
};

/** The wipe divider over the stage: a slider whose track spans 8%–92% of it. */
const WipeDivider = ({
  wipe,
  onWipeChange,
}: {
  wipe: number;
  onWipeChange: (value: number) => void;
}) => (
  <Slider<number>
    className="offset-wipe-slider"
    format={(percent) => `${Math.round(percent)} percent reference`}
    largeStep={5}
    max={WIPE_MAX}
    min={WIPE_MIN}
    onValueChange={onWipeChange}
    step={1}
    value={wipe}
  >
    <SliderControl className="offset-wipe-control">
      <SliderTrack className="offset-wipe-track">
        <SliderThumb
          aria-label="Comparison wipe position"
          className="offset-wipe-line"
          onDoubleClick={() => onWipeChange(50)}
          title="Drag left or right to compare moments · Arrow keys adjust"
        >
          <span aria-hidden="true" className="wipe-handle">
            <span>↔</span>
          </span>
        </SliderThumb>
      </SliderTrack>
    </SliderControl>
  </Slider>
);

/** Wipe / Duo / Onion, Repin, and Clear: one toolbar tab stop, arrows between. */
const CompareToolbar = ({
  mode,
  onModeChange,
  onRepin,
  onClear,
}: {
  mode: CompareMode;
  onModeChange: (mode: CompareMode) => void;
  onRepin: () => void;
  onClear: () => void;
}) => (
  <Toolbar aria-label="Comparison view" className="offset-compare-toolbar">
    <ToggleGroup<CompareMode>
      aria-label="Comparison mode"
      className="offset-mode-group"
      deselectable={false}
      onValueChange={(next) => {
        if (next[0]) {
          onModeChange(next[0]);
        }
      }}
      value={[mode]}
    >
      {modeOrder.map((item) => (
        <Toggle
          aria-label={modeLabels[item]}
          className="mode-button"
          key={item}
          title={modeLabels[item]}
          value={item}
        >
          <ModeGlyph mode={item} />
          <span>{modeLabels[item]}</span>
        </Toggle>
      ))}
    </ToggleGroup>
    <ToolbarSeparator className="toolbar-divider" />
    <ToolbarButton
      aria-keyshortcuts="R"
      aria-label="Repin"
      className="mode-button repin-button"
      onClick={onRepin}
      title="Repin current moment"
    >
      <Icon name="pin" />
      <span>Repin</span>
    </ToolbarButton>
    <ToolbarButton
      aria-keyshortcuts="Escape"
      aria-label="Clear reference"
      className="toolbar-icon-button"
      onClick={onClear}
    >
      <Icon name="close" />
    </ToolbarButton>
  </Toolbar>
);

interface ReferenceCaliperProps {
  referenceTime: number;
  currentTime: number;
  duration: number;
  /** Moves the marker while dragging, without capturing a frame. */
  onDrag: (time: number) => void;
  /** Captures the reference frame at a time. */
  onCommit: (time: number) => void;
}

/** The Δ bracket and chip between reference and live, and the draggable R marker. */
const ReferenceCaliper = ({
  referenceTime,
  currentTime,
  duration,
  onDrag,
  onCommit,
}: ReferenceCaliperProps) => {
  const hasFiniteDuration = Number.isFinite(duration) && duration > 0;
  const referenceMax = hasFiniteDuration ? Math.max(0, duration - 0.001) : 1;
  const referencePercent = hasFiniteDuration
    ? clamp((referenceTime / duration) * 100, 0, 100)
    : 0;
  const currentPercent = hasFiniteDuration
    ? clamp((currentTime / duration) * 100, 0, 100)
    : 0;
  const delta = currentTime - referenceTime;
  const deltaText = Math.abs(delta).toFixed(2);

  // Arrows move the reference one second, or a tenth with Shift.
  const handleKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const direction = ARROWS[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    onCommit(referenceTime + direction * (event.shiftKey ? 0.1 : 1));
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="delta-span"
        style={{
          left: `${Math.min(referencePercent, currentPercent)}%`,
          width: `${Math.max(Math.abs(currentPercent - referencePercent), 0.2)}%`,
        }}
      />
      <div
        className="delta-chip"
        style={{
          left: `${clamp((referencePercent + currentPercent) / 2, 8, 92)}%`,
        }}
      >
        <span aria-hidden="true">
          Δ {delta >= 0 ? "+" : "−"}
          {deltaText}s
        </span>
        <span className="sr-only">
          Live is {deltaText} seconds {delta >= 0 ? "ahead of" : "behind"}{" "}
          reference
        </span>
      </div>
      <Slider<number>
        className="offset-reference-slider"
        disabled={!hasFiniteDuration}
        format={(seconds) => formatClock(seconds, true)}
        largeStep={10}
        max={referenceMax}
        min={0}
        onKeyDownCapture={handleKeyDownCapture}
        onValueChange={onDrag}
        onValueCommit={onCommit}
        step={0.001}
        value={clamp(referenceTime, 0, referenceMax)}
      >
        <SliderControl className="offset-reference-control">
          <SliderTrack className="offset-reference-track">
            <SliderThumb
              aria-keyshortcuts="ArrowLeft ArrowRight Home End"
              aria-label={`Reference ${formatClock(referenceTime, true)}. Use arrow keys to move it.`}
              className="reference-marker"
              title="Reference time · Arrow keys move · Shift = fine step"
            >
              <span className="reference-marker-pin" />
              <span className="reference-marker-label">R</span>
            </SliderThumb>
          </SliderTrack>
        </SliderControl>
      </Slider>
    </>
  );
};

/** The floating range for the view: wipe position for Wipe, reference opacity for Onion. */
const ModeRange = ({
  mode,
  wipe,
  ghost,
  onWipeChange,
  onGhostChange,
}: {
  mode: CompareMode;
  wipe: number;
  ghost: number;
  onWipeChange: (value: number) => void;
  onGhostChange: (value: number) => void;
}) => {
  if (mode === "wipe") {
    return (
      <FloatingRange
        aria-label="Comparison wipe position"
        className="offset-floating-range-wipe"
        label="WIPE"
        max={WIPE_MAX}
        min={WIPE_MIN}
        onValueChange={onWipeChange}
        value={wipe}
      />
    );
  }
  if (mode === "ghost") {
    return (
      <FloatingRange
        aria-label="Reference opacity"
        className="offset-floating-range-ghost"
        label="REF OPACITY"
        max={90}
        min={10}
        onValueChange={onGhostChange}
        value={ghost}
      />
    );
  }
  return null;
};

/** The REFERENCE and LIVE timestamp badges in the stage's top corners. */
const Corners = ({
  referenceTime,
  referenceReady,
  currentTime,
}: {
  referenceTime: number | null;
  referenceReady: boolean;
  currentTime: number;
}) => {
  let referenceReadout = "—";
  if (referenceTime !== null) {
    referenceReadout = referenceReady
      ? formatClock(referenceTime, true)
      : "Loading…";
  }
  return (
    <>
      <div
        className="offset-corner offset-corner-reference"
        data-visible={referenceTime !== null || undefined}
      >
        <span className="corner-dot" />
        <span>REFERENCE</span>
        <strong>{referenceReadout}</strong>
      </div>
      <div className="offset-corner offset-corner-live">
        <span className="corner-dot" />
        <span>LIVE</span>
        <strong>{formatClock(currentTime, true)}</strong>
      </div>
    </>
  );
};

/** PIN when nothing is pinned, CLEAR once a reference is. */
const ReferenceToggle = ({
  pinned,
  onPin,
  onClear,
  ref,
}: {
  pinned: boolean;
  onPin: () => void;
  onClear: () => void;
  ref: RefObject<HTMLButtonElement | null>;
}) => (
  <Toggle
    aria-keyshortcuts={pinned ? "Escape" : "R"}
    aria-label={
      pinned ? "Clear reference moment" : "Pin current moment as reference"
    }
    className="offset-reference-toggle"
    onPressedChange={(pressed) => (pressed ? onPin() : onClear())}
    pressed={pinned}
    ref={ref}
    title={pinned ? "Clear reference" : "Pin current moment"}
  >
    <Icon name={pinned ? "close" : "pin"} />
    <span>{pinned ? "CLEAR" : "PIN"}</span>
  </Toggle>
);

export const OffsetSkin = ({
  children,
  source,
  mediaRef,
  style,
  initialMode = "wipe",
  initialReference,
}: OffsetSkinProps) => {
  const time = usePlayer(selectTime);
  const controls = usePlayer(selectControls);
  const referenceVideoRef = useRef<HTMLVideoElement>(null);
  const referenceToggleRef = useRef<HTMLButtonElement>(null);
  const referenceRequestId = useRef(0);
  const referenceAbort = useRef<AbortController | null>(null);
  const presentedFrameRef = useRef<{
    mediaTime: number;
    wallTime: number;
  } | null>(null);
  const [referenceTime, setReferenceTime] = useState<number | null>(null);
  const [referenceReady, setReferenceReady] = useState(false);
  const [mode, setMode] = useState<CompareMode>(
    () => compareModes[initialMode]
  );
  const [wipe, setWipe] = useState(52);
  const [ghost, setGhost] = useState(42);
  const [announcement, setAnnouncement] = useState("");
  const [referenceError, setReferenceError] = useState("");

  const currentTime = time?.currentTime ?? 0;
  const duration = time?.duration ?? 0;

  // Track the timestamp of the frame the browser actually presented, not just
  // the advancing media clock, so R / Pin capture the moment the viewer saw.
  // The reference-video path remains seek-based and does not depend on this API.
  useEffect(() => {
    let cancelled = false;
    let attachRaf = 0;
    let frameCallbackId = 0;
    let attachedVideo: HTMLVideoElement | null = null;

    presentedFrameRef.current = null;

    const attach = () => {
      if (cancelled) {
        return;
      }
      const video = mediaRef.current;
      if (!video) {
        attachRaf = requestAnimationFrame(attach);
        return;
      }
      attachedVideo = video;
      if (typeof video.requestVideoFrameCallback !== "function") {
        return;
      }
      const onFrame = (_now: number, metadata: { mediaTime: number }) => {
        if (cancelled) {
          return;
        }
        presentedFrameRef.current = {
          mediaTime: metadata.mediaTime,
          wallTime: performance.now(),
        };
        frameCallbackId = video.requestVideoFrameCallback(onFrame);
      };
      frameCallbackId = video.requestVideoFrameCallback(onFrame);
    };

    attach();

    return () => {
      cancelled = true;
      presentedFrameRef.current = null;
      if (attachRaf) {
        cancelAnimationFrame(attachRaf);
      }
      if (
        attachedVideo &&
        frameCallbackId &&
        typeof attachedVideo.cancelVideoFrameCallback === "function"
      ) {
        attachedVideo.cancelVideoFrameCallback(frameCallbackId);
      }
    };
  }, [mediaRef, source]);

  const hasFiniteDuration = Number.isFinite(duration) && duration > 0;
  const referenceMax = hasFiniteDuration ? Math.max(0, duration - 0.001) : 0;

  const normalizeReferenceTime = useCallback(
    (target: number) => {
      if (!Number.isFinite(target)) {
        return 0;
      }
      if (hasFiniteDuration) {
        return clamp(target, 0, referenceMax);
      }
      return Math.max(0, target);
    },
    [hasFiniteDuration, referenceMax]
  );

  /** Cancels a pending reference capture, so its result is ignored. */
  const cancelCapture = useCallback(() => {
    referenceRequestId.current += 1;
    referenceAbort.current?.abort();
  }, []);

  const setReference = useCallback(
    async (target: number, announce = true) => {
      const safeTarget = normalizeReferenceTime(target);
      cancelCapture();
      const controller = new AbortController();
      referenceAbort.current = controller;
      const requestId = referenceRequestId.current;
      setReferenceTime(safeTarget);
      setReferenceReady(false);
      setReferenceError("");
      const video = referenceVideoRef.current;
      if (!video) {
        return;
      }
      try {
        const capturedTime = await captureReference(
          video,
          safeTarget,
          controller.signal
        );
        if (requestId !== referenceRequestId.current) {
          return;
        }
        setReferenceTime(capturedTime);
        setReferenceReady(true);
        if (announce) {
          setAnnouncement(
            `Reference pinned at ${formatClock(capturedTime, true)}. Keep watching to compare.`
          );
        }
      } catch {
        if (requestId !== referenceRequestId.current) {
          return;
        }
        setReferenceReady(false);
        setReferenceTime(null);
        setReferenceError("Reference could not be loaded. Try pinning again.");
        setAnnouncement("Reference frame could not be loaded for this source");
      }
    },
    [cancelCapture, normalizeReferenceTime]
  );

  const pinNow = useCallback(() => {
    if (document.activeElement?.matches(".offset-pin-hero")) {
      referenceToggleRef.current?.focus();
    }
    const media = mediaRef.current;
    let target = media?.currentTime ?? currentTime;
    const presented = presentedFrameRef.current;

    // While playing, currentTime can be slightly ahead of the pixels currently
    // on screen. Prefer the most recently presented frame when it is fresh and
    // still agrees with the live media clock. Paused/seeking/unsupported cases
    // intentionally fall back to currentTime.
    if (media && !media.paused && !media.seeking && presented) {
      const ageMs = performance.now() - presented.wallTime;
      const clockGap = Math.abs(target - presented.mediaTime);
      if (ageMs <= 250 && clockGap <= 0.25) {
        target = presented.mediaTime;
      }
    }

    setReference(target);
  }, [currentTime, mediaRef, setReference]);

  const clearReference = useCallback(() => {
    if (
      document.activeElement?.closest(
        ".offset-compare-toolbar, .offset-reference-slider, .offset-wipe-slider, .offset-floating-range"
      )
    ) {
      referenceToggleRef.current?.focus();
    }
    cancelCapture();
    setReferenceError("");
    setReferenceTime(null);
    setReferenceReady(false);
    setAnnouncement("Reference cleared");
  }, [cancelCapture]);

  const resetForSource = useEffectEvent(() => {
    cancelCapture();
    setReferenceError("");
    setReferenceTime(null);
    setReferenceReady(false);
    if (initialReference !== undefined) {
      setReference(initialReference, false);
    }
  });

  // A new source loads into the reference <video> too, so the pin resets with
  // it and the initial reference is captured from that element.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- syncs with the reference <video>, an external system.
    resetForSource();
    return cancelCapture;
  }, [cancelCapture, source]);

  // Only the player holding focus responds, so several can share a page.
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }
    if ((event.target as Element).closest(TEXT_ENTRY)) {
      return;
    }
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      pinNow();
    } else if (event.key === "Escape" && referenceTime !== null) {
      event.preventDefault();
      clearReference();
    }
  };

  // While dragging, the marker shows the pointer's time without seeking the
  // reference; the capture runs once the drag commits.
  const handleReferenceDrag = (next: number) => {
    cancelCapture();
    setReferenceReady(false);
    setReferenceTime(next);
  };

  const pinned = referenceTime !== null;

  return (
    <Container
      aria-label="OFFSET temporal comparison video player"
      className="offset-player"
      data-compare-mode={pinned ? mode : "off"}
      data-reference-ready={referenceReady || undefined}
      onKeyDown={handleKeyDown}
      style={style}
    >
      <div className="offset-stage">
        <div className="offset-live-plane">{children}</div>
        <div
          aria-hidden="true"
          className="offset-reference-plane"
          style={
            {
              "--offset-ghost": `${ghost / 100}`,
              "--offset-wipe": `${wipe}%`,
            } as CSSProperties
          }
        >
          <video
            className="offset-reference-video"
            muted
            playsInline
            preload="auto"
            ref={referenceVideoRef}
            src={source}
            tabIndex={-1}
          />
        </div>

        {pinned && mode === "wipe" && (
          <WipeDivider onWipeChange={setWipe} wipe={wipe} />
        )}

        <Corners
          currentTime={currentTime}
          referenceReady={referenceReady}
          referenceTime={referenceTime}
        />

        {pinned ? (
          <CompareToolbar
            mode={mode}
            onClear={clearReference}
            onModeChange={setMode}
            onRepin={pinNow}
          />
        ) : (
          <Button
            aria-keyshortcuts="R"
            className="offset-pin-hero"
            onClick={pinNow}
          >
            <span className="pin-hero-icon">
              <Icon name="pin" />
            </span>
            <span>
              <strong>Pin this moment</strong>
              <small>Keep watching without losing it</small>
            </span>
            <kbd>R</kbd>
          </Button>
        )}
      </div>

      {pinned && (
        <ModeRange
          ghost={ghost}
          mode={mode}
          onGhostChange={setGhost}
          onWipeChange={setWipe}
          wipe={wipe}
        />
      )}

      {referenceError && (
        <output className="offset-reference-status">{referenceError}</output>
      )}

      <div
        className="offset-controls"
        data-visible={(controls?.controlsVisible ?? true) || undefined}
      >
        <div className="offset-caliper" data-active={pinned || undefined}>
          {pinned && (
            <ReferenceCaliper
              currentTime={currentTime}
              duration={duration}
              onCommit={(next) => setReference(next, false)}
              onDrag={handleReferenceDrag}
              referenceTime={referenceTime}
            />
          )}

          <TimeSlider />
        </div>

        <div className="offset-control-row">
          <div className="offset-control-group offset-control-group-left">
            <PlayButton />
            <MuteToggle />
            <TimeReadout />
          </div>

          <div aria-hidden="true" className="offset-wordmark">
            <span className="wordmark-mark">
              <i />
              <b />
            </span>
            <strong>OFFSET</strong>
          </div>

          <div className="offset-control-group offset-control-group-right">
            <ReferenceToggle
              onClear={clearReference}
              onPin={pinNow}
              pinned={pinned}
              ref={referenceToggleRef}
            />
            <FullscreenButton />
          </div>
        </div>
      </div>

      <CoreHotkey action="togglePaused" keys="Space" />
      <CoreHotkey action="toggleMuted" keys="m" />
      <CoreHotkey action="toggleFullscreen" keys="f" />
      <CoreHotkey action="seekStep" keys="ArrowLeft" value={-5} />
      <CoreHotkey action="seekStep" keys="ArrowRight" value={5} />
      <CoreStatusAnnouncer className="sr-only" />
      <output aria-atomic="true" aria-live="polite" className="sr-only">
        {announcement}
      </output>
      <ErrorDialog />
    </Container>
  );
};
