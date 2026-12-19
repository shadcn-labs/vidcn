/*
 * FIELD — tape counter
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: a React component.
 */
import { useLayoutEffect, useRef } from "react";

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** Always `HH MM SS`, so the width never jumps (SPEC §2). */
export const formatCounter = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "-- -- --";
  }
  return `${pad(seconds / 3600)} ${pad((seconds % 3600) / 60)} ${pad(seconds % 60)}`;
};

/** S size: `MM:SS`. */
export const formatShort = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "--:--";
  }
  return `${pad(seconds / 60)}:${pad(seconds % 60)}`;
};

const ROLL = [
  { opacity: 0.2, transform: "translateY(-100%)" },
  { opacity: 1, transform: "translateY(0)" },
];

export interface TapeCounterProps {
  text: string;
  /** Digits that change roll in from above, like a tape counter. */
  roll: boolean;
}

/**
 * One fixed-width, clipped cell per character; a rolling glyph never
 * overlaps its neighbours. Rolls are off under reduced motion.
 */
export const TapeCounter = ({ text, roll }: TapeCounterProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(text);

  useLayoutEffect(() => {
    const el = ref.current;
    const before = shown.current;
    shown.current = text;
    if (
      !el ||
      !roll ||
      before.length !== text.length ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const glyphs = el.querySelectorAll<HTMLElement>(".field-digit > span");
    for (const [i, glyph] of glyphs.entries()) {
      if (before[i] !== text[i] && text[i] !== " ") {
        glyph.animate?.(ROLL, {
          duration: 140,
          easing: "cubic-bezier(.2,0,0,1)",
        });
      }
    }
  }, [roll, text]);

  const cells = Array.from(text, (char, position) => ({
    char,
    id: `${text.length}:${position}`,
  }));

  return (
    <span aria-hidden="true" className="field-counter" ref={ref}>
      {cells.map((cell) => (
        <span className="field-digit" key={cell.id}>
          <span>{cell.char}</span>
        </span>
      ))}
    </span>
  );
};
