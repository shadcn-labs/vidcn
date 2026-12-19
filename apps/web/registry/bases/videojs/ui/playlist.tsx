"use client";

import {
  selectPlayback,
  selectSource,
  selectTime,
  usePlayer,
} from "@videojs/react";
import { useEffect, useId, useRef } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";
import { useRovingFocus } from "../lib/use-roving-focus";

export interface PlaylistItem {
  id: string;
  title: string;
  src: string;
  poster?: string;
  description?: string;
  /** Duration in seconds, shown before the item loads. */
  duration?: number;
}

export interface PlaylistProps extends Omit<
  ComponentProps<"section">,
  "children" | "onChange"
> {
  items: PlaylistItem[];
  /** Id of the item the player is showing. */
  value: string;
  onValueChange: (id: string) => void;
  /** Move to the next item when the media ends, and keep playing. */
  autoAdvance?: boolean;
  className?: string;
  /** Heading and accessible name of the playlist. */
  label?: string;
}

const resolveSrc = (src: string) => new URL(src, document.baseURI).href;

const startPlayback = async (play: () => Promise<void>) => {
  try {
    await play();
  } catch {
    // Playback was refused; the viewer can press play.
  }
};

export const Playlist = ({
  items,
  value,
  onValueChange,
  autoAdvance = true,
  className,
  label = "Playlist",
  ...props
}: PlaylistProps) => {
  const headingId = useId();
  const store = usePlayer();
  const ended = usePlayer((state) => selectPlayback(state)?.ended ?? false);
  const currentSrc = usePlayer(
    (state) => selectSource(state)?.currentSrc ?? ""
  );
  const canPlay = usePlayer((state) => selectSource(state)?.canPlay ?? false);
  const mediaDuration = usePlayer((state) => selectTime(state)?.duration ?? 0);
  const progress = usePlayer((state) => {
    const time = selectTime(state);
    return time && Number.isFinite(time.duration) && time.duration > 0
      ? Math.max(0, Math.min(time.currentTime / time.duration, 1))
      : 0;
  });
  const activeIndex = items.findIndex((item) => item.id === value);
  const activeSrc = items[activeIndex]?.src;
  const next = items[activeIndex + 1];
  const nextId = next?.id;
  const nextSrc = next?.src;
  const getItemProps = useRovingFocus(items.length, activeIndex);
  /** Resolved source to start playing once the player has loaded it. */
  const pendingPlay = useRef<string | null>(null);

  useEffect(() => {
    if (pendingPlay.current && canPlay && currentSrc === pendingPlay.current) {
      pendingPlay.current = null;
      const play = selectPlayback(store.state)?.play;
      if (play) {
        startPlayback(play);
      }
    }
  }, [canPlay, currentSrc, store]);

  // `ended` belongs to the active item only once the player has loaded its source.
  useEffect(() => {
    if (
      autoAdvance &&
      ended &&
      activeSrc &&
      nextId &&
      nextSrc &&
      currentSrc === resolveSrc(activeSrc)
    ) {
      pendingPlay.current = resolveSrc(nextSrc);
      onValueChange(nextId);
    }
  }, [
    autoAdvance,
    ended,
    currentSrc,
    activeSrc,
    nextId,
    nextSrc,
    onValueChange,
  ]);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2
          className="min-w-0 truncate text-sm font-semibold"
          id={headingId}
          title={label}
        >
          {label}
        </h2>
        {activeIndex === -1 ? null : (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {activeIndex + 1} / {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          This playlist is empty.
        </p>
      ) : (
        <ol
          aria-labelledby={headingId}
          className="min-h-0 flex-1 overflow-y-auto p-1.5"
        >
          {items.map((item, index) => {
            const active = index === activeIndex;
            const title = item.title.trim() || "Untitled";
            const duration =
              active && mediaDuration ? mediaDuration : item.duration;
            return (
              <li key={item.id}>
                <button
                  {...getItemProps(index)}
                  aria-current={active ? "true" : undefined}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-1.5 text-left outline-none hover:bg-accent/60 hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                  onClick={() => {
                    if (active) {
                      return;
                    }
                    // Keep playing across the switch when the current item was playing.
                    const playing =
                      selectPlayback(store.state)?.paused === false;
                    pendingPlay.current = playing ? resolveSrc(item.src) : null;
                    onValueChange(item.id);
                  }}
                  type="button"
                >
                  <span className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                    {item.poster ? (
                      <span
                        aria-hidden
                        className="absolute inset-0 bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${JSON.stringify(item.poster)})`,
                        }}
                      />
                    ) : null}
                    {duration !== undefined &&
                    Number.isFinite(duration) &&
                    duration > 0 ? (
                      <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[10px] font-medium text-white tabular-nums">
                        {formatTime(duration)}
                      </span>
                    ) : null}
                    {active ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-white/30"
                      >
                        <span
                          className="block h-full origin-left bg-primary"
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]"
                      title={title}
                    >
                      {title}
                    </span>
                    {item.description ? (
                      <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
