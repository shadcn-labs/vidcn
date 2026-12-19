"use client";

import {
  isMediaTextTrackCapable,
  selectTime,
  useMedia,
  usePlayer,
  useTextCues,
  useTextTracks,
} from "@videojs/react";
import type { MediaTextTrack } from "@videojs/react";
import { useEffect, useId, useMemo, useRef } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";
import { useRovingFocus } from "../lib/use-roving-focus";

const CAPTION_TRACKS = { kind: ["captions", "subtitles"] } as const;
const NO_TRACK = () => false;

export interface TranscriptProps extends Omit<
  ComponentProps<"section">,
  "children"
> {
  className?: string;
  /** Heading and accessible name of the transcript. */
  label?: string;
  /** Keep the active cue in view by scrolling the transcript, never the page. */
  autoScroll?: boolean;
}

/** A disabled media track loads no cues. Hide it instead, so its cues load without drawing captions. */
const loadTrackCues = (media: unknown, track: MediaTextTrack) => {
  if (!isMediaTextTrackCapable(media)) {
    return;
  }
  for (const textTrack of media.textTracks) {
    if (
      textTrack.kind === track.kind &&
      textTrack.label === track.label &&
      textTrack.language === track.language &&
      textTrack.mode === "disabled"
    ) {
      textTrack.mode = "hidden";
      return;
    }
  }
};

export const Transcript = ({
  className,
  label = "Transcript",
  autoScroll = true,
  ...props
}: TranscriptProps) => {
  const headingId = useId();
  const store = usePlayer();
  const media = useMedia();
  const [track] = useTextTracks(CAPTION_TRACKS);
  const trackId = track?.id;
  const filter = useMemo(
    () =>
      trackId
        ? (candidate: MediaTextTrack) => candidate.id === trackId
        : NO_TRACK,
    [trackId]
  );
  const cues = useTextCues(filter);
  // Derived from the store's time, so the highlight follows seeks while paused too.
  const activeIndex = usePlayer((state) => {
    const time = selectTime(state)?.currentTime ?? 0;
    return cues.findLastIndex(
      (cue) => cue.startTime <= time && time < cue.endTime
    );
  });
  const getItemProps = useRovingFocus(cues.length, activeIndex);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (track?.source === "media" && track.mode === "disabled") {
      loadTrackCues(media, track);
    }
  }, [media, track]);

  useEffect(() => {
    const list = listRef.current;
    if (
      !autoScroll ||
      !list ||
      activeIndex === -1 ||
      list.contains(document.activeElement)
    ) {
      return;
    }
    const item = list.children[activeIndex];
    if (!(item instanceof HTMLElement)) {
      return;
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    list.scrollTo({
      behavior: reduceMotion ? "auto" : "smooth",
      top: item.offsetTop - (list.clientHeight - item.offsetHeight) / 2,
    });
  }, [activeIndex, autoScroll]);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <h2
        className="truncate border-b px-4 py-3 text-sm font-semibold"
        id={headingId}
        title={label}
      >
        {label}
      </h2>
      {cues.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No transcript for this video.
        </p>
      ) : (
        <ol
          aria-labelledby={headingId}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
          ref={listRef}
        >
          {cues.map((cue, index) => (
            <li key={cue.id}>
              <button
                {...getItemProps(index)}
                aria-current={index === activeIndex ? "true" : undefined}
                className="flex w-full cursor-pointer items-baseline gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-muted-foreground outline-none hover:bg-accent/60 hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                onClick={() => selectTime(store.state)?.seek(cue.startTime)}
                type="button"
              >
                <time
                  className="min-w-10 shrink-0 text-xs tabular-nums"
                  dateTime={`PT${Math.max(0, Math.floor(cue.startTime))}S`}
                >
                  {formatTime(cue.startTime)}
                </time>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {cue.text.trim() || "—"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
