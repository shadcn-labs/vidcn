"use client";

import { selectTextTrack, selectTime, usePlayer } from "@videojs/react";
import type { MediaTextCue } from "@videojs/react";
import { useId } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";
import { useRovingFocus } from "../lib/use-roving-focus";

const NO_CUES: MediaTextCue[] = [];

export interface ChapterListProps extends Omit<
  ComponentProps<"section">,
  "children"
> {
  className?: string;
  /** Heading and accessible name of the list. */
  label?: string;
}

export const ChapterList = ({
  className,
  label = "Chapters",
  ...props
}: ChapterListProps) => {
  const headingId = useId();
  const chapters = usePlayer(
    (state) => selectTextTrack(state)?.chaptersCues ?? NO_CUES
  );
  const activeIndex = usePlayer((state) => {
    const time = selectTime(state)?.currentTime ?? 0;
    return (selectTextTrack(state)?.chaptersCues ?? NO_CUES).findLastIndex(
      (cue) => cue.startTime <= time
    );
  });
  const store = usePlayer();
  const getItemProps = useRovingFocus(chapters.length, activeIndex);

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
      {chapters.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No chapters for this video.
        </p>
      ) : (
        <ol
          aria-labelledby={headingId}
          className="min-h-0 flex-1 overflow-y-auto p-1.5"
        >
          {chapters.map((chapter, index) => {
            const title = chapter.text.trim() || `Chapter ${index + 1}`;
            return (
              <li key={chapter.id}>
                <button
                  {...getItemProps(index)}
                  aria-current={index === activeIndex ? "true" : undefined}
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                  onClick={() =>
                    selectTime(store.state)?.seek(chapter.startTime)
                  }
                  type="button"
                >
                  <span className="min-w-6 shrink-0 text-xs text-muted-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate font-medium"
                    title={title}
                  >
                    {title}
                  </span>
                  <time
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                    dateTime={`PT${Math.max(0, Math.floor(chapter.startTime))}S`}
                  >
                    {formatTime(chapter.startTime)}
                  </time>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
