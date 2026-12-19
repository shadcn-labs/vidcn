"use client";

import {
  Menu,
  PlaybackRateRadioGroup,
  selectPlaybackRate,
  usePlayer,
} from "@videojs/react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const FALLBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

const normalizeRates = (rates: readonly number[] | undefined) => {
  const valid = [
    ...new Set(
      (rates ?? []).filter((rate) => Number.isFinite(rate) && rate > 0)
    ),
  ];
  return valid.length ? valid : FALLBACK_RATES;
};

export interface PlaybackSpeedMenuProps {
  className?: string;
  /** Rates to offer, in order. Defaults to the player's rates. */
  rates?: number[];
}

export const PlaybackSpeedMenu = ({
  className,
  rates,
}: PlaybackSpeedMenuProps) => {
  const playerRates = usePlayer(selectPlaybackRate)?.playbackRates;
  const offeredRates = normalizeRates(
    rates ?? (playerRates?.length ? playerRates : FALLBACK_RATES)
  );

  return (
    <Menu.Root align="end" side="top">
      <PlaybackRateRadioGroup.Root label="Playback speed" rates={offeredRates}>
        <Menu.Trigger
          aria-label="Playback speed"
          className={cn(
            "inline-flex h-9 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-md px-2 text-sm font-semibold text-white tabular-nums outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default disabled:opacity-50 data-hidden:hidden data-open:bg-white/15",
            className
          )}
        >
          <PlaybackRateRadioGroup.Value />
        </Menu.Trigger>
        <Menu.Popup className="z-50 min-w-36 overflow-auto rounded-lg bg-neutral-950/90 p-1 text-sm text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md [--media-menu-side-offset:8px]">
          <Menu.Content>
            <PlaybackRateRadioGroup.Options
              className="grid gap-0.5"
              renderItem={(itemProps, item) => (
                <Menu.RadioItem
                  {...itemProps}
                  className="flex h-8 cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 tabular-nums outline-none select-none data-disabled:cursor-default data-disabled:opacity-50 data-highlighted:bg-white/15"
                >
                  {item.label}
                  <Menu.ItemIndicator checked={item.checked}>
                    <Check aria-hidden className="size-4" />
                  </Menu.ItemIndicator>
                </Menu.RadioItem>
              )}
            />
          </Menu.Content>
        </Menu.Popup>
      </PlaybackRateRadioGroup.Root>
    </Menu.Root>
  );
};
