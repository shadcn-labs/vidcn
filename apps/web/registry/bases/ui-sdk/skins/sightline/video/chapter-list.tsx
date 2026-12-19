"use client";

import { Button } from "@ui-sdk/react/button";
import {
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import type { MediaTextCue } from "@videojs/react";
import type { Ref } from "react";

import { formatTime } from "./format";
import { Icon } from "./icons";
import type { Label } from "./use-label";

interface ChapterProps {
  activeIndex: number;
  chapters: readonly MediaTextCue[];
  label: Label;
}

export interface ChapterTriggerProps extends ChapterProps {
  triggerRef: Ref<HTMLButtonElement>;
}

/** Shows the current chapter and opens the chapter panel. Place inside the `Collapsible`. */
export const ChapterTrigger = ({
  activeIndex,
  chapters,
  label,
  triggerRef,
}: ChapterTriggerProps) => {
  const chapter = chapters[activeIndex];
  let name = label("Your own moment");
  if (chapter?.text) {
    name = chapter.text;
  } else if (chapters.length) {
    name = label("Choose a chapter");
  }

  return (
    <CollapsibleTrigger
      aria-label={`${label("Chapters")}, ${chapters.length}. ${name}`}
      className="sl-chapter-trigger"
      ref={triggerRef}
    >
      <span className="sl-step-number">
        {chapter ? String(activeIndex + 1).padStart(2, "0") : "—"}
      </span>
      <span className="sl-step-copy">
        <span>
          {chapters.length
            ? `${label("Chapter")} ${activeIndex >= 0 ? activeIndex + 1 : "—"} / ${chapters.length}`
            : label("Guide rail")}
        </span>
        <strong>{name}</strong>
      </span>
      <Icon name="chapters" />
      <span className="sl-open-word">{label("Chapters")}</span>
    </CollapsibleTrigger>
  );
};

export interface ChapterPanelProps extends ChapterProps {
  onClose: () => void;
  onSelect: (index: number) => void;
}

/** The chapter panel: a UI SDK listbox whose selection is the current chapter. Place inside the `Collapsible`. */
export const ChapterPanel = ({
  activeIndex,
  chapters,
  label,
  onClose,
  onSelect,
}: ChapterPanelProps) => (
  <CollapsiblePanel
    aria-label={label("Video chapters")}
    className="sl-chapters"
    render={<section />}
  >
    <div className="sl-chapter-heading">
      <span>{label("Go straight to the detail")}</span>
      <Button
        aria-label={label("Close chapters")}
        className="sl-icon"
        onClick={onClose}
      >
        <Icon name="close" />
      </Button>
    </div>
    {chapters.length ? (
      <Listbox
        activation="manual"
        aria-label={label("Video chapters")}
        className="sl-chapter-list"
        // Choosing the current chapter "deselects" it; treat that as a restart.
        deselectable
        onValueChange={(value) =>
          onSelect(value === null ? activeIndex : Number(value))
        }
        value={activeIndex >= 0 ? String(activeIndex) : null}
      >
        {chapters.map((cue, index) => (
          <ListboxItem
            aria-current={index === activeIndex ? "true" : undefined}
            className="sl-chapter-option"
            key={`${cue.startTime}-${index}`}
            label={cue.text}
            value={String(index)}
          >
            <span className="sl-chapter-index">
              {String(index + 1).padStart(2, "0")}
            </span>
            <strong>{cue.text}</strong>
            <span className="sl-chapter-time">{formatTime(cue.startTime)}</span>
          </ListboxItem>
        ))}
      </Listbox>
    ) : (
      <p className="sl-empty">
        {label(
          "No chapters supplied. In Practice, set A and B to make your own range."
        )}
      </p>
    )}
  </CollapsiblePanel>
);
