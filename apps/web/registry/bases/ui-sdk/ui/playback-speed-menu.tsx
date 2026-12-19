"use client";

import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { selectPlaybackRate, useContainer, usePlayer } from "@videojs/react";
import { CheckIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const DEFAULT_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

const formatRate = (rate: number) =>
  `${Number.isFinite(rate) ? Number(rate.toFixed(2)) : 1}×`;

const normalizeRates = (rates: readonly number[] | undefined) => {
  const valid = [
    ...new Set(
      (rates ?? []).filter((rate) => Number.isFinite(rate) && rate > 0)
    ),
  ];
  return valid.length ? valid : DEFAULT_RATES;
};

export type PlaybackSpeedMenuProps = Omit<
  ComponentProps<typeof MenuTrigger>,
  "children" | "className"
> & {
  className?: string;
  /** The rates to offer. Defaults to the player's rates. */
  rates?: number[];
};

export const PlaybackSpeedMenu = ({
  className,
  rates,
  ...props
}: PlaybackSpeedMenuProps) => {
  const state = usePlayer(selectPlaybackRate);
  // The popup renders into the player container, so it stays visible in
  // fullscreen, where only the fullscreen element's subtree is painted.
  const container = useContainer();
  if (!state) {
    return null;
  }

  const { playbackRate, playbackRateAvailability, setPlaybackRate } = state;
  const options = normalizeRates(
    rates ?? (state.playbackRates.length ? state.playbackRates : DEFAULT_RATES)
  );

  return (
    <Menu container={container}>
      <MenuTrigger
        aria-label={`Playback speed, ${formatRate(playbackRate)}`}
        className={cn(
          "inline-flex h-8 min-w-11 shrink-0 items-center justify-center rounded-md px-2 text-sm font-medium text-white tabular-nums outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 disabled:pointer-events-none disabled:opacity-50 data-open:bg-white/15",
          className
        )}
        disabled={playbackRateAvailability === "unsupported"}
        {...props}
      >
        {formatRate(playbackRate)}
      </MenuTrigger>
      <MenuContent
        align="end"
        className="z-50 m-0 max-h-(--available-height) min-w-36 origin-(--transform-origin) overflow-y-auto rounded-lg border border-white/10 bg-black/85 p-1 text-white shadow-lg backdrop-blur-md outline-none data-closed:hidden"
        side="top"
        sideOffset={8}
      >
        <MenuGroup>
          <MenuGroupLabel className="px-2 py-1.5 text-xs font-medium text-white/60">
            Speed
          </MenuGroupLabel>
          <MenuRadioGroup
            onValueChange={(value) => setPlaybackRate(Number(value))}
            value={String(playbackRate)}
          >
            {options.map((rate) => (
              <MenuRadioItem
                className="relative flex cursor-default items-center rounded-md py-1.5 pr-2 pl-8 text-sm tabular-nums outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-white/15"
                closeOnSelect
                key={rate}
                label={rate === 1 ? "Normal" : formatRate(rate)}
                value={String(rate)}
              >
                <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
                  <MenuItemIndicator>
                    <CheckIcon className="size-4" />
                  </MenuItemIndicator>
                </span>
                {rate === 1 ? "Normal" : formatRate(rate)}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
};
