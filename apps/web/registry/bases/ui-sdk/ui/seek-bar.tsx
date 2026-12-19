"use client";

import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import type { SliderValueChangeDetails } from "@ui-sdk/react/slider";
import {
  selectBuffer,
  selectStreamType,
  selectTime,
  usePlayer,
} from "@videojs/react";
import { useRef, useState } from "react";
import type { ComponentProps, KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";

/** Seconds the arrow keys move the playhead. */
const KEY_STEP = 5;
/** How often a drag seeks the media while the thumb moves, in milliseconds. */
const SCRUB_INTERVAL = 150;
const ARROWS: Record<string, 1 | -1> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

/** Seeks, ignoring the rejection a newer seek or a source change causes. */
const trySeek = async (
  seek: (time: number) => Promise<number>,
  time: number
) => {
  try {
    await seek(time);
  } catch {
    // Superseded; the player already moved on.
  }
};

export type SeekBarProps = Omit<ComponentProps<"div">, "children">;

export const SeekBar = ({ className, ...props }: SeekBarProps) => {
  const time = usePlayer(selectTime);
  const buffer = usePlayer(selectBuffer);
  const streamType = usePlayer(selectStreamType)?.streamType;
  // The value a drag or key holds until the media has seeked there, so the
  // thumb never jumps back to the old playhead mid-interaction.
  const [held, setHeld] = useState<number | null>(null);
  const request = useRef(0);
  const lastScrub = useRef(0);

  const duration = time?.duration ?? Number.NaN;
  const seekable =
    streamType !== "live" && Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const currentTime = seekable
    ? Math.max(0, Math.min(time?.currentTime ?? 0, max))
    : 0;
  const value = held ?? currentTime;
  const seek = time?.seek;

  const seekTo = async (target: number) => {
    if (!seek) {
      return;
    }
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await trySeek(seek, target);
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
        trySeek(seek, next);
      }
    }
  };

  // Plain arrows move five seconds. The slider's own steps stay fine-grained
  // so a drag lands anywhere; Page Up/Down and Shift+arrows use `largeStep`.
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
    const rtl =
      horizontal && getComputedStyle(event.currentTarget).direction === "rtl";
    const delta = KEY_STEP * direction * (rtl ? -1 : 1);
    seekTo(Math.min(max, Math.max(0, value + delta)));
  };

  const bufferedEnd = seekable
    ? (buffer?.buffered.find(
        ([start, end]) => start <= currentTime && currentTime <= end
      )?.[1] ?? 0)
    : 0;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 text-xs text-white tabular-nums",
        className
      )}
      {...props}
    >
      <span className="min-w-9 shrink-0 text-right">
        {seekable ? formatTime(value) : "--:--"}
      </span>
      <Slider<number>
        className="relative flex-1"
        disabled={!seekable}
        format={(seconds) =>
          `${formatTime(seconds)} of ${formatTime(duration)}`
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
        <SliderControl className="group/seek relative flex h-5 w-full cursor-pointer touch-none items-center select-none data-disabled:cursor-default data-disabled:opacity-50">
          <SliderTrack className="relative h-1 grow overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/seek:h-1.5">
            <div
              aria-hidden
              className="absolute inset-y-0 left-0 bg-white/35"
              style={{
                width: `${Math.max(0, Math.min(100, (bufferedEnd / max) * 100))}%`,
              }}
            />
            <SliderIndicator className="rounded-full bg-white" />
          </SliderTrack>
          <SliderThumb
            aria-label="Seek"
            className="block size-3 shrink-0 rounded-full bg-white shadow-md transition-[box-shadow,scale] select-none group-hover/seek:scale-110 has-focus-visible:ring-4 has-focus-visible:ring-white/40 data-dragging:scale-125 data-disabled:hidden"
          />
        </SliderControl>
      </Slider>
      <span className="min-w-9 shrink-0">
        {seekable ? formatTime(duration) : "--:--"}
      </span>
    </div>
  );
};
