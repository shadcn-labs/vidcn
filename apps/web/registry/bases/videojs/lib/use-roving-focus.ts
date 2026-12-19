"use client";

import { useRef, useState } from "react";
import type { FocusEvent, KeyboardEvent } from "react";

/**
 * Roving tabindex for a vertical list of native buttons: one item is tabbable, the arrow keys, Home, and End move
 * focus between items. While focus is outside the list, the tab stop follows `activeIndex`.
 */
export const useRovingFocus = (count: number, activeIndex: number) => {
  const items = useRef<(HTMLElement | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const tabStop = Math.min(
    Math.max(focusedIndex ?? activeIndex, 0),
    Math.max(count - 1, 0)
  );

  return (index: number) => ({
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!items.current.includes(event.relatedTarget as HTMLElement | null)) {
        setFocusedIndex(null);
      }
    },
    onFocus: () => setFocusedIndex(index),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      let next: number | null = null;
      if (event.key === "ArrowDown") {
        next = Math.min(index + 1, count - 1);
      } else if (event.key === "ArrowUp") {
        next = Math.max(index - 1, 0);
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = count - 1;
      }
      if (next !== null) {
        event.preventDefault();
        items.current[next]?.focus();
      }
    },
    ref: (element: HTMLElement | null) => {
      items.current[index] = element;
    },
    tabIndex: index === tabStop ? 0 : -1,
  });
};
