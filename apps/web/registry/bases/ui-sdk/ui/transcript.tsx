"use client";

import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import {
  isMediaTextTrackCapable,
  selectTime,
  useActiveTextCues,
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

const SUBTITLES = { kind: ["captions", "subtitles"] } as const;
/** How long auto-scroll waits after the reader scrolls or uses the keyboard, in milliseconds. */
const READER_PAUSE = 4000;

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

/** Cue text without WebVTT tags like `<v Speaker>` or `<b>`. */
const plainText = (text: string) => text.replaceAll(/<[^>]+>/g, "").trim();

export type TranscriptProps = Omit<ComponentProps<"div">, "children"> & {
  /** The transcript's heading and accessible name. */
  label?: string;
  /** Whether the list follows the active cue. Pauses while the reader scrolls. */
  autoScroll?: boolean;
};

export const Transcript = ({
  autoScroll = true,
  className,
  label = "Transcript",
  ...props
}: TranscriptProps) => {
  const labelId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const lastReaderInput = useRef(0);
  const [track] = useTextTracks(SUBTITLES);
  useLoadedTrack(track);

  const trackId = track?.id;
  // A function filter must keep its identity, or the cues are re-watched every render.
  const filter = useMemo(
    () => (candidate: MediaTextTrack) => candidate.id === trackId,
    [trackId]
  );
  const cues = useTextCues(filter);
  const activeCues = useActiveTextCues(filter);
  const active = activeCues.at(-1);
  const seek = usePlayer(selectTime)?.seek;

  const activeId = active?.id ?? null;
  useEffect(() => {
    const list = listRef.current;
    if (
      !autoScroll ||
      !list ||
      activeId === null ||
      performance.now() - lastReaderInput.current < READER_PAUSE
    ) {
      return;
    }
    const item = list.querySelector<HTMLElement>(
      `[data-cue-id="${CSS.escape(activeId)}"]`
    );
    if (!item) {
      return;
    }
    // Scroll only this list, never the page: scrollIntoView would move every scrolling ancestor.
    const offset =
      item.getBoundingClientRect().top -
      list.getBoundingClientRect().top +
      list.scrollTop;
    list.scrollTo({
      behavior: "smooth",
      top: offset - (list.clientHeight - item.offsetHeight) / 2,
    });
  }, [activeId, autoScroll]);

  const markReaderInput = () => {
    lastReaderInput.current = performance.now();
  };

  const seekTo = async (id: string | null) => {
    // Pressing the current cue "deselects" it; treat that as a replay.
    const cue = id === null ? active : cues.find((item) => item.id === id);
    if (!cue || !seek) {
      return;
    }
    try {
      await seek(cue.startTime);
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
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 outline-none"
          deselectable
          onKeyDown={markReaderInput}
          onTouchMove={markReaderInput}
          onValueChange={seekTo}
          onWheel={markReaderInput}
          ref={listRef}
          value={activeId}
        >
          {cues.map((cue) => {
            const text = plainText(cue.text);
            return (
              <ListboxItem
                aria-current={cue === active ? "true" : undefined}
                className="flex cursor-pointer gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground outline-none select-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring data-highlighted:bg-accent/60 aria-[current=true]:bg-accent aria-[current=true]:text-accent-foreground"
                data-cue-id={cue.id}
                key={cue.id}
                label={text}
                value={cue.id}
              >
                <span className="min-w-10 shrink-0 pt-px text-xs tabular-nums opacity-70">
                  {formatTime(cue.startTime)}
                </span>
                <span className="min-w-0 flex-1 leading-relaxed [overflow-wrap:anywhere]">
                  {text || "—"}
                </span>
              </ListboxItem>
            );
          })}
        </Listbox>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">
          No transcript for this video.
        </p>
      )}
    </div>
  );
};
