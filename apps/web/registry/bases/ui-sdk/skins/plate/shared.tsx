"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { useTranslator } from "@videojs/react/i18n";
import { useCallback } from "react";
import type { ReactElement, ReactNode } from "react";

import { plateStrings } from "./i18n";

export interface Cue {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
}

export const pad = (n: number): string => String(n).padStart(2, "0");

/** The chapter playing at `time`, by index, or -1 before the first. */
export const activeIndex = (cues: readonly Cue[], time: number): number => {
  for (let i = cues.length - 1; i >= 0; i -= 1) {
    if (time >= cues[i].startTime - 0.05) {
      return i;
    }
  }
  return -1;
};

/** A time as Video.js writes it: 0:07, 12:07, 1:02:07. */
export const formatTime = (time: number): string => {
  if (!Number.isFinite(time)) {
    return "0:00";
  }
  const total = Math.max(0, Math.floor(time));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = pad(total % 60);
  return hours > 0
    ? `${hours}:${pad(minutes)}:${seconds}`
    : `${minutes}:${seconds}`;
};

/** Plate's own words (`pl.*`), in the player's locale. */
export const usePlateText = () => {
  const translate = useTranslator();
  return useCallback(
    (key: keyof typeof plateStrings) =>
      translate(`pl.${key}`, { default: plateStrings[key] }),
    [translate]
  );
};

/**
 * A key with Plate's tooltip: its name and, when it has one, its hotkey. The trigger element is a UI SDK
 * Button or Toggle; the tooltip trigger renders as it, so one button does both jobs.
 */
export const Tip = ({
  children,
  label,
  shortcut,
  trigger,
}: {
  children: ReactNode;
  label: string;
  shortcut?: string;
  trigger: ReactElement;
}) => (
  <Tooltip shortcut={shortcut}>
    <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
    <TooltipContent className="pl-tooltip" side="top" sideOffset={8}>
      <span>{label}</span>
      {shortcut ? <TooltipShortcut className="pl-tooltip-key" /> : null}
    </TooltipContent>
  </Tooltip>
);
