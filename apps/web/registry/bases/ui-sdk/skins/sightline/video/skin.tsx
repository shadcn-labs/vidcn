"use client";

import { Button } from "@ui-sdk/react/button";
import { Collapsible } from "@ui-sdk/react/collapsible";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { Container } from "@videojs/react";
import type { MediaTextCue } from "@videojs/react";
import { useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

import { CoreHotkey, CoreStatusAnnouncer } from "../../lib/core-behaviors";

import { useSightline } from "../player";
import { ChapterPanel, ChapterTrigger } from "./chapter-list";
import { formatPoint } from "./format";
import { GuideRail } from "./guide-rail";
import { PracticePanel } from "./practice-panel";
import { ScreenOverlays } from "./screen-overlays";
import { Timeline } from "./timeline";
import { Transport } from "./transport";
import { useLabel } from "./use-label";
import { usePracticeLoop } from "./use-practice-loop";

import "./skin.css";

type Mode = "watch" | "practice";

export interface VideoSkinProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  title?: string;
  subtitle?: string;
  /** Identifies the media; pass a new key when changing assets so a loop never carries over. */
  sourceKey?: string;
  initialMode?: Mode;
  practiceDisabled?: boolean;
}

/**
 * The chapter under the playhead. At the exact ended boundary the final
 * chapter stays current only when its cue reaches that boundary; intentional
 * VTT gaps stay unselected.
 */
const findActiveChapter = (
  chapters: readonly MediaTextCue[],
  currentTime: number,
  duration: number,
  ended: boolean
) => {
  const atEnd =
    ended &&
    Number.isFinite(duration) &&
    duration > 0 &&
    currentTime === duration;
  return chapters.findLastIndex(
    (cue, index) =>
      (currentTime >= cue.startTime && currentTime < cue.endTime) ||
      (atEnd &&
        cue.endTime === duration &&
        cue.startTime < duration &&
        index === chapters.length - 1)
  );
};

/** SIGHTLINE, with UI SDK controls. Mode changes never replace the media element. */
export const VideoSkin = ({
  children,
  className = "",
  style,
  title = "Video",
  subtitle = "",
  sourceKey = "",
  initialMode = "watch",
  practiceDisabled = false,
}: VideoSkinProps) => {
  const label = useLabel();
  const store = useSightline();
  const { chapters, currentTime, duration, ended } = useSightline((s) => ({
    chapters: s.chaptersCues,
    currentTime: s.currentTime,
    duration: s.duration,
    ended: s.ended,
  }));
  const loop = usePracticeLoop({ disabled: practiceDisabled, sourceKey });
  const [mode, setMode] = useState<Mode>(initialMode);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const toolsId = useId();
  const toolsTrigger = useRef<HTMLButtonElement>(null);
  const chapterTrigger = useRef<HTMLButtonElement>(null);
  const chapterRequest = useRef(0);

  const activeIndex = findActiveChapter(chapters, currentTime, duration, ended);
  let guideDetail = label("Practice range");
  if (loop.range) {
    guideDetail = label("Loop range");
  } else if (chapters.length) {
    guideDetail = label("Chapters");
  }

  const closeChapters = () => {
    setChaptersOpen(false);
    chapterTrigger.current?.focus();
  };

  const resetLoop = () => {
    loop.reset();
    chapterTrigger.current?.focus();
  };

  const selectChapter = async (index: number) => {
    const cue = chapters[index];
    if (!cue) {
      return;
    }
    chapterRequest.current += 1;
    const request = chapterRequest.current;
    loop.reset(false);
    setNotice("");
    closeChapters();
    try {
      await store.seek(cue.startTime);
    } catch {
      if (request === chapterRequest.current) {
        setNotice(label("Could not seek to this chapter."));
      }
    }
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    if (next === "watch") {
      setChaptersOpen(false);
      setToolsOpen(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") {
      return;
    }
    if (chaptersOpen) {
      closeChapters();
      event.stopPropagation();
    } else if (
      toolsOpen &&
      mode === "practice" &&
      toolsTrigger.current?.offsetParent !== null
    ) {
      setToolsOpen(false);
      toolsTrigger.current?.focus();
      event.stopPropagation();
    }
  };

  return (
    <Container
      aria-label={`${title} — SIGHTLINE video player`}
      className={`sightline ${className}`}
      data-loop-active={loop.range ? true : undefined}
      data-mode={mode}
      data-preset="video"
      data-theme="sightline"
      onKeyDown={handleKeyDown}
      style={style}
    >
      <div className="sl-screen">
        {children}
        <ScreenOverlays label={label} looping={loop.range !== null} />
      </div>

      <div className="sl-deck">
        <div className="sl-context">
          <div className="sl-title">
            <span aria-hidden="true" className="sl-brand-rails">
              <i />
              <i />
            </span>
            <div>
              <strong>{title}</strong>
              {subtitle && <span>{subtitle}</span>}
            </div>
          </div>
          <ToggleGroup<Mode>
            aria-label={label("Viewing mode")}
            className="sl-mode"
            deselectable={false}
            onValueChange={([next]) => {
              if (next) {
                changeMode(next);
              }
            }}
            value={[mode]}
          >
            <Toggle value="watch">{label("Watch")}</Toggle>
            <Toggle value="practice">
              {label("Practice")}
              <span aria-hidden="true">↗</span>
            </Toggle>
          </ToggleGroup>
        </div>

        <Collapsible
          className="sl-chapter-scope"
          onOpenChange={setChaptersOpen}
          open={chaptersOpen}
        >
          <div
            aria-label={label("Dual guide rails")}
            className="sl-rails"
            role="group"
          >
            <div className="sl-playback-rail" data-rail="playback">
              <div className="sl-rail-label">
                <span>{label("Playback")}</span>
              </div>
              <Timeline chapters={chapters} label={label} />
            </div>
            <div className="sl-guide-rail" data-rail="guide">
              <div className="sl-rail-label">
                <span>{label("Guide")}</span>
                <span className="sl-rail-detail">{guideDetail}</span>
              </div>
              <GuideRail
                activeIndex={activeIndex}
                chapters={chapters}
                currentTime={currentTime}
                duration={duration}
                loop={loop}
              />
            </div>
            <div className="sl-guide-meta">
              <ChapterTrigger
                activeIndex={activeIndex}
                chapters={chapters}
                label={label}
                triggerRef={chapterTrigger}
              />
              {loop.range && (
                <div className="sl-loop-summary">
                  <span>
                    <b>
                      {formatPoint(loop.range.start)}–
                      {formatPoint(loop.range.end)}
                    </b>
                    <small>
                      {(loop.range.end - loop.range.start).toFixed(1)}s ·{" "}
                      {loop.repeats} {label("repeats")}
                    </small>
                  </span>
                  <Button onClick={resetLoop}>{label("Stop loop")}</Button>
                </div>
              )}
            </div>
          </div>

          <ChapterPanel
            activeIndex={activeIndex}
            chapters={chapters}
            label={label}
            onClose={closeChapters}
            onSelect={selectChapter}
          />
        </Collapsible>

        <Transport label={label} />

        {mode === "practice" && (
          <PracticePanel
            label={label}
            loop={loop}
            onReset={resetLoop}
            onToolsOpenChange={setToolsOpen}
            toolsId={toolsId}
            toolsOpen={toolsOpen}
            toolsTrigger={toolsTrigger}
          />
        )}
        <p
          aria-atomic="true"
          aria-live="polite"
          className="sl-feedback"
          role="status"
        >
          {loop.message || notice}
        </p>
      </div>
      <CoreStatusAnnouncer
        className="sl-sr"
        labels={{
          seekedTo: (time) =>
            loop.suppressSeekAnnouncement()
              ? ""
              : `${label("Seeked to")} ${formatPoint(time)}`,
        }}
      />
      <CoreHotkey action="togglePaused" keys="Space" />
      <CoreHotkey action="togglePaused" keys="k" />
      <CoreHotkey action="toggleMuted" keys="m" />
      <CoreHotkey action="toggleFullscreen" keys="f" />
      <CoreHotkey action="toggleSubtitles" keys="c" />
      <CoreHotkey action="seekStep" keys="ArrowLeft" value={-5} />
      <CoreHotkey action="seekStep" keys="ArrowRight" value={5} />
      <CoreHotkey action="volumeStep" keys="ArrowUp" value={0.05} />
      <CoreHotkey action="volumeStep" keys="ArrowDown" value={-0.05} />
    </Container>
  );
};
