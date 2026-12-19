/*
 * FIELD — themes + accent contrast guard (SPEC §13)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: a React hook keyed on the theme and accent props.
 *
 * Themes are pure CSS (tokens.css): data-field-theme="putty|ink|liquid|
 * holiday-snow|holiday-pine". The guard runs at runtime: if --field-accent has
 * less than 3:1 contrast against --field-key, it is darkened in 4% steps until
 * it passes (or lightened, on dark keys where darkening can't help).
 */
import { useLayoutEffect, useSyncExternalStore } from "react";
import type { RefObject } from "react";

export const THEMES = [
  "putty",
  "ink",
  "liquid",
  "holiday-snow",
  "holiday-pine",
] as const;
export type Theme = (typeof THEMES)[number];

type RGBA = [number, number, number, number];

/** Resolve any CSS colour to rgba via the browser. */
const parse = (color: string, probe: HTMLElement): RGBA | null => {
  probe.style.color = "";
  probe.style.color = color;
  if (!probe.style.color) {
    return null;
  }
  // Resolve modern CSS colours (including OKLCH) into the space used by the guard.
  probe.style.color = `color(from ${probe.style.color} srgb r g b / alpha)`;
  const c = getComputedStyle(probe).color;
  const srgb = c.startsWith("color(srgb ");
  if (!srgb && !c.startsWith("rgb")) {
    return null;
  }
  const m = c.match(/-?\d*\.?\d+(?:e[+-]?\d+)?/gi);
  if (!m || m.length < 3) {
    return null;
  }
  const [r, g, b, a = "1"] = m;
  const channel = (value: string) =>
    Math.max(0, Math.min(255, Number(value) * (srgb ? 255 : 1)));
  return [channel(r), channel(g), channel(b), Number(a)];
};

const lin = (v: number) => {
  const s = v / 255;
  return s <= 0.039_28 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: RGBA) =>
  0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a: RGBA, b: RGBA) => {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Translucent keys (Liquid) sit over the picture: judge them over a dark frame. */
const over = ([r, g, b, a]: RGBA, [br, bg, bb]: RGBA): RGBA => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
  1,
];
const hex = ([r, g, b]: RGBA) =>
  `#${[r, g, b]
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;

/**
 * Measures the accent the root resolves to against its key colour and, when it
 * falls under 3:1, writes a corrected `--field-accent` on the root.
 */
export const guardAccent = (root: HTMLElement): boolean => {
  const cs = getComputedStyle(root);
  const probe = document.createElement("span");
  probe.hidden = true;
  root.append(probe);
  const accent = parse(cs.getPropertyValue("--field-accent").trim(), probe);
  const keyRaw = parse(cs.getPropertyValue("--field-key").trim(), probe);
  probe.remove();
  if (!accent || !keyRaw) {
    return false;
  }
  const key = keyRaw[3] < 1 ? over(keyRaw, [24, 24, 22, 1]) : keyRaw;

  let c = accent[3] < 1 ? over(accent, key) : accent;
  let ratio = contrast(c, key);
  if (ratio >= 3) {
    return false;
  }
  // Light keys: darken the accent; dark keys: lighten it.
  const darken = luminance(key) > 0.18;
  for (let i = 0; i < 40 && ratio < 3; i += 1) {
    c = darken
      ? [c[0] * 0.96, c[1] * 0.96, c[2] * 0.96, 1]
      : [
          c[0] + (255 - c[0]) * 0.04,
          c[1] + (255 - c[1]) * 0.04,
          c[2] + (255 - c[2]) * 0.04,
          1,
        ];
    ratio = contrast(c, key);
  }
  root.style.setProperty("--field-accent", hex(c));
  return true;
};

const REDUCED_TRANSPARENCY = "(prefers-reduced-transparency: reduce)";

const subscribeTransparency = (onChange: () => void) => {
  const query = matchMedia(REDUCED_TRANSPARENCY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Writes the requested accent, then corrects it when it can't be read on the keys. */
export const useAccentGuard = (
  root: RefObject<HTMLElement | null>,
  theme: Theme,
  accent: string | undefined
) => {
  const reducedTransparency = useSyncExternalStore(
    subscribeTransparency,
    () => matchMedia(REDUCED_TRANSPARENCY).matches,
    () => false
  );

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    if (accent) {
      el.style.setProperty("--field-accent", accent);
    } else {
      el.style.removeProperty("--field-accent");
    }
    el.toggleAttribute("data-field-accent-guarded", guardAccent(el));
  }, [accent, reducedTransparency, root, theme]);
};
