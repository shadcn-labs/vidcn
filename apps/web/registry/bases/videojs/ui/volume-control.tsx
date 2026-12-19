"use client";

import {
  MuteButton,
  selectVolume,
  usePlayer,
  VolumeSlider,
} from "@videojs/react";
import { Volume1, Volume2, VolumeX } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const LOW_VOLUME = 0.5;

export interface VolumeControlProps extends Omit<
  ComponentProps<"div">,
  "children"
> {
  className?: string;
}

const VolumeIcon = ({ muted, volume }: { muted: boolean; volume: number }) => {
  if (muted || volume === 0) {
    return <VolumeX aria-hidden className="size-5" />;
  }
  if (volume < LOW_VOLUME) {
    return <Volume1 aria-hidden className="size-5" />;
  }
  return <Volume2 aria-hidden className="size-5" />;
};

export const VolumeControl = ({ className, ...props }: VolumeControlProps) => {
  const state = usePlayer(selectVolume);
  const muted = state?.muted ?? false;
  const volume = state?.volume ?? 1;
  const canSetVolume = state?.volumeAvailability === "available";

  return (
    <div
      className={cn(
        "group/volume flex items-center gap-1 text-white",
        className
      )}
      {...props}
    >
      <MuteButton className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default disabled:opacity-50 data-hidden:hidden">
        <VolumeIcon muted={muted} volume={volume} />
      </MuteButton>
      {canSetVolume ? (
        <VolumeSlider.Root className="group/slider relative flex h-5 w-24 shrink-0 cursor-pointer touch-none items-center rounded-full outline-none select-none">
          <VolumeSlider.Track className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-150 group-data-interactive/slider:h-1.5">
            <VolumeSlider.Fill className="absolute inset-y-0 left-0 w-(--media-slider-fill) rounded-full bg-white" />
          </VolumeSlider.Track>
          <VolumeSlider.Thumb className="absolute top-1/2 left-(--media-slider-fill) size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md ring-white/50 outline-none focus-visible:ring-4" />
        </VolumeSlider.Root>
      ) : null}
    </div>
  );
};
