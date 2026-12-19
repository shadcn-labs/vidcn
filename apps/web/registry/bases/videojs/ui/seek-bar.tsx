"use client";

import {
  selectStreamType,
  selectTime,
  Time,
  TimeSlider,
  usePlayer,
} from "@videojs/react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const SEEK_STEP = 5;
const LARGE_SEEK_STEP = 10;

export interface SeekBarProps extends Omit<ComponentProps<"div">, "children"> {
  className?: string;
}

export const SeekBar = ({ className, ...props }: SeekBarProps) => {
  const duration = usePlayer(selectTime)?.duration ?? 0;
  const streamType = usePlayer(selectStreamType)?.streamType;
  const disabled =
    streamType === "live" || !Number.isFinite(duration) || duration <= 0;

  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 text-xs font-medium text-white tabular-nums",
        className
      )}
      {...props}
    >
      <Time.Value className="min-w-10 shrink-0 text-right" type="current" />
      <TimeSlider.Root
        className="group/slider relative flex h-5 min-w-0 flex-1 cursor-pointer touch-none items-center rounded-full outline-none select-none data-disabled:cursor-default data-disabled:opacity-50"
        disabled={disabled}
        largeStep={LARGE_SEEK_STEP}
        step={SEEK_STEP}
      >
        <TimeSlider.Track className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-150 group-data-interactive/slider:h-1.5">
          <TimeSlider.Buffer className="absolute inset-y-0 left-0 w-(--media-slider-buffer) rounded-full bg-white/40" />
          <TimeSlider.Fill className="absolute inset-y-0 left-0 w-(--media-slider-fill) rounded-full bg-white group-data-dragging/slider:w-(--media-slider-pointer)" />
        </TimeSlider.Track>
        <TimeSlider.Thumb className="absolute top-1/2 left-(--media-slider-fill) size-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-white shadow-md ring-white/50 outline-none transition-transform duration-150 group-data-dragging/slider:left-(--media-slider-pointer) group-data-interactive/slider:scale-100 focus-visible:scale-100 focus-visible:ring-4" />
        <TimeSlider.Preview className="pointer-events-none absolute bottom-full mb-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] opacity-0 transition-opacity group-data-pointing/slider:opacity-100">
          <TimeSlider.Value type="pointer" />
        </TimeSlider.Preview>
      </TimeSlider.Root>
      <Time.Value className="min-w-10 shrink-0" type="duration" />
    </div>
  );
};
