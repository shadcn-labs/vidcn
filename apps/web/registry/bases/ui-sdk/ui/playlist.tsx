"use client";

import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import { selectPlayback, selectTime, usePlayer } from "@videojs/react";
import { useEffect, useId, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";

export interface PlaylistItem {
  id: string;
  title: string;
  src: string;
  poster?: string;
  description?: string;
  /** Length in seconds. The playing item falls back to the media's duration. */
  duration?: number;
}

export type PlaylistProps = Omit<
  ComponentProps<"div">,
  "children" | "onChange"
> & {
  items: PlaylistItem[];
  /** The id of the item that's loaded. */
  value: string;
  onValueChange: (id: string) => void;
  /** Whether the next item loads and plays when one ends. */
  autoAdvance?: boolean;
  /** The playlist's heading and accessible name. */
  label?: string;
};

/** Starts playback, ignoring the rejection a blocked autoplay or a newer source causes. */
const tryPlay = async (play: () => Promise<void>) => {
  try {
    await play();
  } catch {
    // The reader can still press play.
  }
};

export const Playlist = ({
  autoAdvance = true,
  className,
  items,
  label = "Playlist",
  onValueChange,
  value,
  ...props
}: PlaylistProps) => {
  const labelId = useId();
  const playback = usePlayer(selectPlayback);
  const time = usePlayer(selectTime);
  // Set when an item is chosen or the last one ended; the next source plays once it's loaded.
  const resume = useRef(false);
  const wasEnded = useRef(false);

  const index = items.findIndex((item) => item.id === value);
  const next = index === -1 ? undefined : items[index + 1];
  const ended = playback?.ended ?? false;

  useEffect(() => {
    // Only the moment playback ends advances, not every render while it stays ended.
    const justEnded = ended && !wasEnded.current;
    wasEnded.current = ended;
    if (justEnded && autoAdvance && next) {
      resume.current = true;
      onValueChange(next.id);
    }
  }, [autoAdvance, ended, next, onValueChange]);

  const play = playback?.play;
  useEffect(() => {
    if (resume.current && play) {
      resume.current = false;
      tryPlay(play);
    }
  }, [value, play]);

  const [brokenPosters, setBrokenPosters] = useState<Set<string>>(
    () => new Set()
  );
  const duration = time?.duration ?? Number.NaN;
  const progress =
    Number.isFinite(duration) && duration > 0
      ? Math.max(0, Math.min(1, (time?.currentTime ?? 0) / duration))
      : 0;

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <div
        className="flex items-baseline justify-between gap-2 border-b px-4 py-3 text-sm"
        id={labelId}
      >
        <span className="min-w-0 truncate font-medium" title={label}>
          {label}
        </span>
        {index !== -1 && (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {index + 1} / {items.length}
          </span>
        )}
      </div>
      {items.length ? (
        <Listbox
          activation="manual"
          aria-labelledby={labelId}
          className="min-h-0 flex-1 overflow-y-auto p-1 outline-none"
          onValueChange={(id) => {
            if (id !== null && id !== value) {
              resume.current = true;
              onValueChange(id);
            }
          }}
          value={index === -1 ? null : value}
        >
          {items.map((item) => {
            const current = item.id === value;
            const title = item.title.trim() || "Untitled";
            const length = item.duration ?? (current ? duration : undefined);
            const showPoster =
              Boolean(item.poster) && !brokenPosters.has(item.poster as string);
            return (
              <ListboxItem
                aria-current={current ? "true" : undefined}
                className="flex cursor-pointer items-center gap-3 rounded-lg p-2 text-sm outline-none select-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring data-highlighted:bg-accent/60 aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                key={item.id}
                label={title}
                value={item.id}
              >
                <span className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                  {showPoster && (
                    // oxlint-disable-next-line nextjs/no-img-element -- registry code runs outside Next.js too.
                    <img
                      alt=""
                      className="size-full object-cover"
                      decoding="async"
                      loading="lazy"
                      onError={() => {
                        if (item.poster) {
                          setBrokenPosters((prev) =>
                            new Set(prev).add(item.poster as string)
                          );
                        }
                      }}
                      src={item.poster}
                    />
                  )}
                  {length !== undefined &&
                    Number.isFinite(length) &&
                    length >= 0 && (
                      <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[10px] font-medium text-white tabular-nums">
                        {formatTime(length)}
                      </span>
                    )}
                  {current && (
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-white/30"
                    >
                      <span
                        className="block h-full origin-left bg-primary"
                        style={{ transform: `scaleX(${progress})` }}
                      />
                    </span>
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-medium" title={title}>
                    {title}
                  </span>
                  {item.description && (
                    <span className="line-clamp-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      {item.description}
                    </span>
                  )}
                </span>
              </ListboxItem>
            );
          })}
        </Listbox>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">
          This playlist is empty.
        </p>
      )}
    </div>
  );
};
