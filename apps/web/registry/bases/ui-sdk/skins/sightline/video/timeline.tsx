"use client";

import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import type { SliderValueChangeDetails } from "@ui-sdk/react/slider";
import type { MediaTextCue } from "@videojs/react";
import { useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";

import { useSightline } from "../player";
import { formatTime } from "./format";
import type { Label } from "./use-label";

/** Seconds the arrow keys move the playhead, like the player's hotkeys. */
const KEY_STEP = 5;
/** How often a drag seeks the media while the thumb moves, in milliseconds. */
const SCRUB_INTERVAL = 150;
const ARROWS: Record<string, 1 | -1> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === "rtl";

export interface TimelineProps {
  chapters: readonly MediaTextCue[];
  label: Label;
}

/** The playback rail: a UI SDK slider bound to the player's time. */
export const Timeline = ({ chapters, label }: TimelineProps) => {
  const store = useSightline();
  const state = useSightline((s) => ({
    buffered: s.buffered,
    currentTime: s.currentTime,
    duration: s.duration,
    streamType: s.streamType,
  }));
  // The value a drag or key holds until the media has seeked there, so the
  // thumb never jumps back to the old playhead mid-interaction.
  const [held, setHeld] = useState<number | null>(null);
  // Where the pointer hovers along the rail, from 0 to 1.
  const [pointer, setPointer] = useState<number | null>(null);
  const request = useRef(0);
  const lastScrub = useRef(0);

  const seekable =
    state.streamType !== "live" &&
    Number.isFinite(state.duration) &&
    state.duration > 0;
  const max = seekable ? state.duration : 1;
  const value = held ?? (seekable ? clamp(state.currentTime, max) : 0);

  const trySeek = async (time: number) => {
    try {
      await store.seek(time);
    } catch {
      // Superseded by a newer seek or a source change.
    }
  };

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await trySeek(target);
    if (id === request.current) {
      setHeld(null);
    }
  };

  const handleValueChange = (
    next: number,
    details: SliderValueChangeDetails
  ) => {
    setHeld(next);
    const now = performance.now();
    if (
      details.reason === "drag" &&
      now - lastScrub.current >= SCRUB_INTERVAL
    ) {
      lastScrub.current = now;
      trySeek(next);
    }
  };

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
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
    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const sign = horizontal && isRtl(event.currentTarget) ? -1 : 1;
    seekTo(clamp(value + KEY_STEP * direction * sign, max));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) {
      return;
    }
    const ratio = clamp((event.clientX - rect.left) / rect.width, 1);
    setPointer(isRtl(event.currentTarget) ? 1 - ratio : ratio);
  };

  const bufferedEnd = seekable
    ? (state.buffered.find(
        ([start, end]) => start <= value && value <= end
      )?.[1] ?? 0)
    : 0;
  const pointerTime = pointer === null ? 0 : pointer * max;
  const pointerChapter = chapters.findLast(
    (cue) => pointerTime >= cue.startTime && pointerTime < cue.endTime
  );

  return (
    <Slider<number>
      disabled={!seekable}
      format={(seconds) =>
        `${formatTime(seconds)} of ${formatTime(state.duration)}`
      }
      largeStep={10}
      max={max}
      min={0}
      onKeyDownCapture={handleKeyDownCapture}
      onValueChange={handleValueChange}
      onValueCommit={seekTo}
      step={0.01}
      thumbAlignment="edge"
      value={value}
    >
      <SliderControl
        className="sl-timeline"
        onPointerLeave={() => setPointer(null)}
        onPointerMove={handlePointerMove}
        style={
          {
            "--media-slider-buffer": `${(clamp(bufferedEnd, max) / max) * 100}%`,
            "--media-slider-pointer": `${(pointer ?? 0) * 100}%`,
          } as CSSProperties
        }
      >
        <SliderTrack className="sl-track">
          <div aria-hidden="true" className="sl-buffer" />
          <SliderIndicator className="sl-fill" />
        </SliderTrack>
        <SliderThumb aria-label={label("Seek")} className="sl-thumb" />
        <div
          aria-hidden="true"
          className="sl-preview"
          data-visible={(seekable && pointer !== null) || undefined}
        >
          <span>{formatTime(pointerTime)}</span>
          {pointerChapter?.text && <span>{pointerChapter.text}</span>}
        </div>
      </SliderControl>
    </Slider>
  );
};
