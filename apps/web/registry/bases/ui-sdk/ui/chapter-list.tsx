"use client";

import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import {
  isMediaTextTrackCapable,
  selectTextTrack,
  selectTime,
  useMedia,
  usePlayer,
  useTextTracks,
} from "@videojs/react";
import type { MediaTextTrack } from "@videojs/react";
import { useEffect, useId } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { formatTime } from "../lib/format-time";

const CHAPTERS = { kind: "chapters" } as const;

/** Moves a disabled `<track>` to `hidden`: a disabled track never loads its cues, a hidden one does without showing. */
const loadTrackCues = (media: unknown, track: MediaTextTrack) => {
  if (!isMediaTextTrackCapable(media)) {
    return;
  }
  for (const native of media.textTracks) {
    if (
      native.mode === "disabled" &&
      native.kind === track.kind &&
      native.label === track.label &&
      native.language === track.language
    ) {
      native.mode = "hidden";
      return;
    }
  }
};

const useLoadedTrack = (track: MediaTextTrack | undefined) => {
  const media = useMedia();
  useEffect(() => {
    if (track?.mode === "disabled" && track.source === "media") {
      loadTrackCues(media, track);
    }
  }, [media, track]);
};

export type ChapterListProps = Omit<ComponentProps<"div">, "children"> & {
  /** The list's heading and accessible name. */
  label?: string;
};

export const ChapterList = ({
  className,
  label = "Chapters",
  ...props
}: ChapterListProps) => {
  const labelId = useId();
  const [track] = useTextTracks(CHAPTERS);
  useLoadedTrack(track);
  const cues = usePlayer(selectTextTrack)?.chaptersCues ?? [];
  const time = usePlayer(selectTime);
  const currentTime = time?.currentTime ?? 0;
  const active = cues.findLast(
    (cue) => currentTime >= cue.startTime && currentTime < cue.endTime
  );

  const seekTo = async (id: string | null) => {
    // Pressing the current chapter "deselects" it; treat that as a restart.
    const cue = id === null ? active : cues.find((item) => item.id === id);
    if (!cue || !time) {
      return;
    }
    try {
      await time.seek(cue.startTime);
    } catch {
      // Superseded by a newer seek or a source change.
    }
  };

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <div
        className="truncate border-b px-4 py-3 text-sm font-medium"
        id={labelId}
        title={label}
      >
        {label}
      </div>
      {cues.length ? (
        <Listbox
          activation="manual"
          aria-labelledby={labelId}
          className="min-h-0 flex-1 overflow-y-auto p-1 outline-none"
          deselectable
          onValueChange={seekTo}
          value={active?.id ?? null}
        >
          {cues.map((cue, index) => {
            const title = cue.text.trim() || `Chapter ${index + 1}`;
            return (
              <ListboxItem
                aria-current={cue === active ? "true" : undefined}
                className="group/chapter flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none select-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring data-highlighted:bg-accent/60 aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                key={cue.id}
                label={title}
                value={cue.id}
              >
                <span className="min-w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className="min-w-0 flex-1 truncate font-medium"
                  title={title}
                >
                  {title}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatTime(cue.startTime)}
                </span>
              </ListboxItem>
            );
          })}
        </Listbox>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">
          No chapters for this video.
        </p>
      )}
    </div>
  );
};
