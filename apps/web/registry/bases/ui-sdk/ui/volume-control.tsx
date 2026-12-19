"use client";

import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { selectVolume, usePlayer } from "@videojs/react";
import { Volume1Icon, Volume2Icon, VolumeXIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type VolumeControlProps = Omit<ComponentProps<"div">, "children">;

export const VolumeControl = ({ className, ...props }: VolumeControlProps) => {
  const state = usePlayer(selectVolume);
  if (!state) {
    return null;
  }

  const { muted, setMuted, setVolume, volume, volumeAvailability } = state;
  const safeVolume = Number.isFinite(volume)
    ? Math.max(0, Math.min(1, volume))
    : 0;
  const level = muted ? 0 : safeVolume;
  let Icon = Volume2Icon;
  if (level === 0) {
    Icon = VolumeXIcon;
  } else if (level < 0.5) {
    Icon = Volume1Icon;
  }

  return (
    <div
      className={cn(
        "group/volume flex items-center gap-1 text-white",
        className
      )}
      {...props}
    >
      <Toggle
        aria-label="Mute"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60"
        onPressedChange={(pressed) => {
          setMuted(pressed);
          if (!pressed && volume === 0) {
            setVolume(0.5);
          }
        }}
        pressed={muted || volume === 0}
      >
        <ToggleIcon>
          <Icon className="size-5" />
        </ToggleIcon>
      </Toggle>
      {volumeAvailability !== "unsupported" && (
        <Slider<number>
          className="w-20 shrink-0"
          format={{ style: "percent" }}
          max={1}
          min={0}
          onValueChange={(next) => {
            setVolume(next);
            if (muted && next > 0) {
              setMuted(false);
            }
          }}
          step={0.01}
          thumbAlignment="edge"
          value={level}
        >
          <SliderControl className="relative flex h-5 w-full cursor-pointer touch-none items-center select-none data-disabled:opacity-50">
            <SliderTrack className="relative h-1 grow overflow-hidden rounded-full bg-white/25">
              <SliderIndicator className="rounded-full bg-white" />
            </SliderTrack>
            <SliderThumb
              aria-label="Volume"
              className="block size-3 shrink-0 rounded-full bg-white shadow-md select-none has-focus-visible:ring-4 has-focus-visible:ring-white/40"
            />
          </SliderControl>
        </Slider>
      )}
    </div>
  );
};
