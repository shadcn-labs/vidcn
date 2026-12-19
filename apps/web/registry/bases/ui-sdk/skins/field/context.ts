"use client";

import { createContext, useContext } from "react";
import type { RefObject } from "react";

import type { KeySounds } from "./sounds";

/** Size steps (SPEC §3): XL ≥ 900, M ≥ 600, S ≥ 400, XS below. */
export type Size = "xl" | "m" | "s" | "xs";

export interface Bubble {
  /** Restarts the grow animation for every new bubble. */
  id: number;
  text: string;
  /** Centre of the key the bubble grows out of, from the pill's left edge. */
  left: number;
}

export interface BubbleOptions {
  persist?: boolean;
  ms?: number;
}

export interface DocPip {
  /** The FIELD window (Document Picture-in-Picture) can open here. */
  supported: boolean;
  active: boolean;
  toggle: () => void;
  close: () => void;
}

export interface FieldContextValue {
  root: RefObject<HTMLDivElement | null>;
  size: Size;
  sounds: KeySounds;
  /** Keeps the controls on screen for a reason until released. */
  lock: (why: string, on: boolean) => void;
  bubble: Bubble | null;
  showBubble: (
    anchor: HTMLElement | null,
    text: string,
    options?: BubbleOptions
  ) => void;
  hideBubble: () => void;
  /** When a person last pressed or typed inside the player. */
  lastInput: () => number;
  announce: (text: string) => void;
  docPip: DocPip;
}

export const FieldContext = createContext<FieldContextValue | null>(null);

export const useFieldContext = (): FieldContextValue => {
  const value = useContext(FieldContext);
  if (!value) {
    throw new Error("FIELD controls must be rendered inside FieldSkin.");
  }
  return value;
};

export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
