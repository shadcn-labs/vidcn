"use client";

/*
 * FIELD — tape strip, seek hover + scrub (SPEC §4, states 03)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: a UI SDK slider driven by the Video.js store.
 *
 * Pointer over the strip: a ghost needle follows 1:1 with a counter tag on a
 * hairline above it, and a storyboard frame (Video.js thumbnail) with
 * "02:03 · Chapter". While dragging, the main counter rolls to the scrub time.
 */
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import type { SliderValueChangeDetails } from "@ui-sdk/react/slider";
import { useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

import { CoreThumbnail } from "../lib/core-behaviors";

import { formatCounter, formatShort } from "./counter";
import { useField } from "./player";

/** Seconds the arrow keys move the playhead. */
const KEY_STEP = 5;
/** How often a drag seeks the media while the needle moves, in milliseconds. */
const SCRUB_INTERVAL = 150;
const ARROWS: Record<string, 1 | -1> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

export interface Chapter {
  start: number;
  end: number;
  title: string;
}

/** Seeks, ignoring the rejection a newer seek or a source change causes. */
export const trySeek = async (
  seek: (time: number) => Promise<number>,
  time: number
) => {
  try {
    await seek(time);
  } catch {
    // Superseded; the player already moved on.
  }
};

interface Hover {
  time: number;
  x: number;
  tagX: number;
  frameX: number;
}

export interface StripProps {
  chapters: Chapter[];
  /** Live streams have no seekable strip. */
  live: boolean;
  /** The scrub time the counter shows, or null when nobody scrubs. */
  onScrub: (time: number | null) => void;
  /** Whether the ghost, tag and frame are showing. */
  onPreview: (showing: boolean) => void;
  /** Controls fading takes the preview with them. */
  controlsVisible: boolean;
}

export const Strip = ({
  chapters,
  live,
  onScrub,
  onPreview,
  controlsVisible,
}: StripProps) => {
  const { buffered, currentTime, duration, seek, thumbnails } = useField(
    (s) => ({
      buffered: s.buffered,
      currentTime: s.currentTime,
      duration: s.duration,
      seek: s.seek,
      thumbnails: s.thumbnailsTrack,
    })
  );
  const [held, setHeld] = useState<number | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [dragging, setDragging] = useState(false);
  const request = useRef(0);
  const lastScrub = useRef(0);
  const sliderRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);

  const seekable = !live && Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const playhead = seekable ? Math.min(currentTime, max) : 0;
  const value = held ?? playhead;

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await trySeek(seek, target);
    if (id === request.current) {
      setHeld(null);
    }
  };

  const showAt = (clientX: number) => {
    const slider = sliderRef.current;
    if (!slider || !seekable) {
      return;
    }
    const r = slider.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    const x = pct * r.width;
    // Keep tag + frame inside the strip.
    const clamp = (w: number) =>
      Math.max(w / 2 - 12, Math.min(r.width + 13 - w / 2, x));
    const frameWidth = r.width < 560 ? 166 : 262;
    setHover({
      frameX: clamp(frameWidth),
      tagX: clamp(tagRef.current?.offsetWidth || 80),
      time: pct * duration,
      x,
    });
  };
  const hide = () => {
    hovering.current = false;
    setHover(null);
  };

  const showing = hover !== null;
  useEffect(() => onPreview(showing), [onPreview, showing]);
  useEffect(() => {
    if (!controlsVisible) {
      setHover(null);
    }
  }, [controlsVisible]);

  const handleValueChange = (
    next: number,
    details: SliderValueChangeDetails
  ) => {
    setHeld(next);
    if (details.reason !== "drag" && details.reason !== "track-press") {
      return;
    }
    setDragging(true);
    onScrub(next);
    const now = performance.now();
    if (now - lastScrub.current >= SCRUB_INTERVAL) {
      lastScrub.current = now;
      trySeek(seek, next);
    }
  };
  const handleValueCommit = async (next: number) => {
    setDragging(false);
    onScrub(null);
    if (!hovering.current) {
      setHover(null);
    }
    await seekTo(next);
  };

  // Plain arrows move five seconds; Page Up/Down and Shift+arrows use `largeStep`.
  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = ARROWS[event.key];
    if (
      !seekable ||
      !direction ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    seekTo(Math.min(max, Math.max(0, value + KEY_STEP * direction)));
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse") {
      hovering.current = true;
    }
    if (hovering.current || dragging) {
      showAt(event.clientX);
    }
  };
  useEffect(() => {
    if (!dragging) {
      return;
    }
    const move = (event: PointerEvent) => showAt(event.clientX);
    document.addEventListener("pointermove", move);
    return () => document.removeEventListener("pointermove", move);
  });

  const bufferedEnd = seekable
    ? (buffered.find(
        ([start, end]) => start <= playhead && playhead <= end
      )?.[1] ?? 0)
    : 0;
  const segments = chapters.length > 1 ? chapters : [];
  const ranges = segments.length
    ? segments.map((c) => ({ end: c.end, id: c.start, start: c.start }))
    : [{ end: max, id: 0, start: 0 }];
  const chapter = hover
    ? chapters.find((c) => hover.time >= c.start && hover.time < c.end)
    : undefined;
  const pct = (t: number) => `${(Math.max(0, Math.min(max, t)) / max) * 100}%`;

  return (
    <div className="field-strip">
      <Slider<number>
        className="field-strip-slider"
        disabled={!seekable}
        format={(seconds) =>
          `${formatShort(seconds)} of ${formatShort(duration)}`
        }
        largeStep={10}
        max={max}
        min={0}
        onKeyDownCapture={handleKeyDownCapture}
        onPointerCancel={hide}
        onPointerDown={(event) => showAt(event.clientX)}
        onPointerLeave={() => {
          hovering.current = false;
          if (!dragging) {
            setHover(null);
          }
        }}
        onPointerMove={onPointerMove}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        ref={sliderRef}
        step={0.01}
        style={
          {
            "--field-frame-x": `${hover?.frameX ?? 0}px`,
            "--field-hover-x": `${hover?.x ?? 0}px`,
            "--field-tag-x": `${hover?.tagX ?? 0}px`,
          } as CSSProperties
        }
        value={value}
      >
        <SliderControl className="field-strip-control">
          <SliderTrack className="field-strip-track">
            {ranges.map((range) => {
              const length = range.end - range.start || 1;
              const filled = Math.max(
                0,
                Math.min(1, (bufferedEnd - range.start) / length)
              );
              return (
                <div
                  className="field-strip-chapter"
                  key={range.id}
                  style={{
                    left: pct(range.start),
                    right: `calc(100% - ${pct(range.end)})`,
                  }}
                >
                  <div
                    className="field-strip-buffer"
                    style={{ width: `${filled * 100}%` }}
                  />
                </div>
              );
            })}
            <div className="field-strip-fillrail">
              <SliderIndicator className="field-strip-fill" />
            </div>
            <SliderThumb aria-label="Seek" className="field-needle" />
          </SliderTrack>
        </SliderControl>
        <div aria-hidden="true" className="field-scrub">
          <div className="field-scrub-ghost" />
          <div className="field-scrub-tag" ref={tagRef}>
            {formatCounter(hover?.time ?? 0)}
          </div>
          {thumbnails ? (
            <div className="field-scrub-preview">
              <CoreThumbnail
                className="field-scrub-frame"
                time={hover?.time ?? 0}
              />
              <div className="field-scrub-label">
                {chapter
                  ? `${formatShort(hover?.time ?? 0)} · ${chapter.title}`
                  : formatShort(hover?.time ?? 0)}
              </div>
            </div>
          ) : null}
        </div>
      </Slider>
    </div>
  );
};
