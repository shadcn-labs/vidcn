"use client";

import { Button } from "@ui-sdk/react/button";
import type { MediaTextCue } from "@videojs/react";
import {
  selectPlayback,
  selectPlaybackRate,
  selectTextTrack,
  selectTime,
  selectVolume,
  usePlayer,
} from "@videojs/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

/** Nominal frame rate for the HH:MM:SS:FF readout. Cinema slates count at 24. */
export const FRAMES_PER_SECOND = 24;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const MS_PER_SECOND = 1000;
const COUNTER_DIGITS = 2;
/** Chapter titles read "Name — Description"; the board has room for the name only. */
const NAME_SEPARATOR = " — ";
const SCENE_KEYS: Record<string, 1 | -1> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

const pad = (value: number) => String(value).padStart(COUNTER_DIGITS, "0");

/** `HH:` is its own part so narrow layouts can hide it; the rest is `MM:SS:FF`. */
export const formatTimecode = (
  seconds: number
): { hours: string; rest: string } => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return { hours: "00:", rest: "00:00:00" };
  }
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / SECONDS_PER_HOUR);
  const minutes = Math.floor((whole % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const frames = Math.min(
    FRAMES_PER_SECOND - 1,
    Math.floor((seconds - whole) * FRAMES_PER_SECOND)
  );
  return {
    hours: `${pad(hours)}:`,
    rest: `${pad(minutes)}:${pad(whole % SECONDS_PER_MINUTE)}:${pad(frames)}`,
  };
};

export interface SlateTimecodeProps {
  className?: string;
  /** The current time (default) or the duration. */
  type?: "current" | "duration";
}

/**
 * A camera-style timecode readout (HH:MM:SS:FF). Player state reports the current time a few times per second, which
 * would make the frame digits stutter, so while playing the readout interpolates from the last reported time on each
 * animation frame and re-syncs on every state update. It writes the DOM only when the text changes. Decorative: the
 * skin keeps an accessible time next to it.
 */
export const SlateTimecode = ({
  className,
  type = "current",
}: SlateTimecodeProps) => {
  const time = usePlayer(selectTime);
  const playback = usePlayer(selectPlayback);
  const rate = usePlayer(selectPlaybackRate)?.playbackRate ?? 1;
  const hoursRef = useRef<HTMLSpanElement>(null);
  const restRef = useRef<HTMLSpanElement>(null);

  const duration = time?.duration ?? 0;
  const anchor = type === "duration" ? duration : (time?.currentTime ?? 0);
  const running =
    type === "current" &&
    !!playback &&
    !playback.paused &&
    !playback.ended &&
    !playback.waiting &&
    !time?.seeking;

  useLayoutEffect(() => {
    const write = (seconds: number) => {
      const { hours, rest } = formatTimecode(seconds);
      if (hoursRef.current && hoursRef.current.textContent !== hours) {
        hoursRef.current.textContent = hours;
      }
      if (restRef.current && restRef.current.textContent !== rest) {
        restRef.current.textContent = rest;
      }
    };
    write(anchor);
    if (!running) {
      return;
    }
    const stamp = performance.now();
    const end = Number.isFinite(duration)
      ? duration
      : Number.POSITIVE_INFINITY;
    let frame = 0;
    const tick = (now: number) => {
      write(Math.min(anchor + ((now - stamp) / MS_PER_SECOND) * rate, end));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [anchor, duration, rate, running]);

  return (
    <span aria-hidden="true" className={className}>
      <span className="slate-tc-hours" ref={hoursRef} />
      <span ref={restRef} />
    </span>
  );
};

/**
 * The slate's TAKE counter: every time playback starts again after a pause or the end, it's a new take.
 * Adjusts state while rendering, so every readout of the same player agrees on the count.
 */
export const useTake = (): string => {
  const playback = usePlayer(selectPlayback);
  const playing = !!playback && !playback.paused && !playback.ended;
  const [counter, setCounter] = useState({
    hasPlayed: false,
    take: 1,
    wasPlaying: false,
  });
  if (playing !== counter.wasPlaying) {
    setCounter({
      hasPlayed: counter.hasPlayed || playing,
      take: playing && counter.hasPlayed ? counter.take + 1 : counter.take,
      wasPlaying: playing,
    });
  }
  return pad(counter.take);
};

/** Index of the chapter playing at `time`, or -1 before the first one starts. */
export const findScene = (
  cues: readonly MediaTextCue[],
  time: number
): number => cues.findLastIndex((cue) => time >= cue.startTime);

/** Seeks, ignoring the rejection a newer seek or a source change causes. */
export const trySeek = async (
  seek: ((time: number) => Promise<number>) | undefined,
  time: number
) => {
  try {
    await seek?.(time);
  } catch {
    // Superseded; the player already moved on.
  }
};

/**
 * The SCENE cell, driven by the chapters track: it shows the chapter playing now, and its button cuts to the next
 * scene (Shift+click, or the arrow keys while focused, for the previous one). Without chapters it isn't rendered.
 */
export const SlateSceneCell = () => {
  const cues = usePlayer(selectTextTrack)?.chaptersCues ?? [];
  const time = usePlayer(selectTime);
  if (cues.length === 0) {
    return null;
  }

  const scene = Math.max(findScene(cues, time?.currentTime ?? 0), 0);
  const name = (cues[scene]?.text.split(NAME_SEPARATOR)[0] ?? "").trim();
  const cut = (offset: number) => {
    const next = (scene + offset + cues.length) % cues.length;
    trySeek(time?.seek, cues[next]?.startTime ?? 0);
  };
  // Arrow keys step through scenes here instead of seeking, so the player's own arrow hotkeys must not see them.
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const offset = SCENE_KEYS[event.key];
    if (!offset) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    cut(offset);
  };

  return (
    <div className="slate-scene-cell">
      <Button
        aria-label={`Scene ${scene + 1} of ${cues.length}: ${name}. Next scene`}
        className="slate-cell slate-cell-button"
        onClick={(event) => {
          cut(event.shiftKey ? -1 : 1);
        }}
        onKeyDown={handleKeyDown}
      >
        <span aria-hidden="true" className="slate-label">
          Scene
        </span>
        <span aria-hidden="true" className="slate-cell-value">
          <span className="slate-chalk">{pad(scene + 1)}</span>
          <span className="slate-cell-note slate-scene-name">{name}</span>
        </span>
      </Button>
    </div>
  );
};

const crankOf = (rate: number) => {
  if (rate < 1) {
    return "over";
  }
  return rate > 1 ? "under" : undefined;
};

/**
 * The FPS cell, which doubles as a speed control in camera terms. Slow motion is shot overcranked (48 fps played
 * back at 24 looks half speed); fast motion is undercranked. So the cell shows the frame rate a camera would have
 * needed for the current playback rate, and its button steps to the next rate, wrapping to the slowest.
 */
export const SlateSpeedCell = () => {
  const state = usePlayer(selectPlaybackRate);
  const rate = state?.playbackRate ?? 1;
  const crank = crankOf(rate);

  const step = () => {
    if (!state || state.playbackRates.length === 0) {
      return;
    }
    const rates = [...state.playbackRates].toSorted((a, b) => a - b);
    state.setPlaybackRate(rates.find((value) => value > rate) ?? rates[0] ?? 1);
  };

  return (
    <div className="slate-speed-cell" data-crank={crank}>
      <Button
        aria-label={`Playback speed ${rate}×. Change speed`}
        className="slate-cell slate-cell-button"
        disabled={state?.playbackRateAvailability === "unsupported"}
        onClick={step}
      >
        <span aria-hidden="true" className="slate-label">
          FPS
        </span>
        <span aria-hidden="true" className="slate-cell-value">
          <span className="slate-chalk">
            {Math.round(FRAMES_PER_SECOND / rate)}
          </span>
          <span className="slate-cell-note">{crank ? `${crank}crank` : ""}</span>
        </span>
      </Button>
    </div>
  );
};

/** The SOUND cell: "Sync" while sound is on, "MOS" when muted, the on-set mark for a take shot without sound. */
export const SlateSoundCell = () => {
  const volume = usePlayer(selectVolume);
  const mos = !!volume && (volume.muted || volume.volume === 0);
  return (
    <div aria-hidden="true" className="slate-cell slate-sound-cell">
      <span className="slate-label">Sound</span>
      <span className="slate-chalk slate-sound" data-mos={mos || undefined}>
        {mos ? "MOS" : "Sync"}
      </span>
    </div>
  );
};
