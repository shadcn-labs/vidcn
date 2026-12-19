/*
 * FIELD — key sounds
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: reads the level from the Video.js store.
 *
 * Small tape-deck clicks synthesised with the Web Audio API (no audio files).
 * Off by default. The choice is remembered in localStorage. Never plays while
 * the player is muted, and follows the player's volume.
 */
export type KeySound = "tick" | "clunk" | "detent" | "menu";

const STORAGE_KEY = "field:key-sounds";

export const readKeySoundsPref = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
};

export const writeKeySoundsPref = (on: boolean): void => {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode: the choice just won't persist.
  }
};

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

const audioContextClass = (): typeof AudioContext | undefined => {
  if (window.AudioContext) {
    return window.AudioContext;
  }
  // Older Safari only ships the prefixed constructor.
  if ("webkitAudioContext" in window) {
    return window.webkitAudioContext as typeof AudioContext;
  }
  return undefined;
};

const audio = (): AudioContext | null => {
  if (!ctx) {
    const AC = audioContextClass();
    if (!AC) {
      return null;
    }
    ctx = new AC();
  }
  if (ctx.state === "suspended") {
    ctx.resume();
  }
  return ctx;
};

const noiseBuffer = (ac: AudioContext): AudioBuffer => {
  if (noise && noise.sampleRate === ac.sampleRate) {
    return noise;
  }
  const len = Math.floor(ac.sampleRate * 0.08);
  noise = ac.createBuffer(1, len, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return noise;
};

interface BurstOptions {
  freq: number;
  q: number;
  dur: number;
  gain: number;
}

/** A filtered noise burst — the "mechanical" part of every click. */
const burst = (
  ac: AudioContext,
  out: AudioNode,
  t: number,
  opts: BurstOptions
) => {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac);
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = opts.freq;
  filter.Q.value = opts.q;
  const g = ac.createGain();
  g.gain.setValueAtTime(opts.gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
  src.connect(filter).connect(g).connect(out);
  src.start(t);
  src.stop(t + opts.dur + 0.01);
};

interface ThumpOptions {
  from: number;
  to: number;
  dur: number;
  gain: number;
}

/** A short pitched body — gives the clunk its weight. */
const thump = (
  ac: AudioContext,
  out: AudioNode,
  t: number,
  { from, to, dur, gain }: ThumpOptions
) => {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.01);
};

export const playKeySound = (kind: KeySound, volume = 1): void => {
  const ac = audio();
  if (!ac || volume <= 0) {
    return;
  }
  const t = ac.currentTime + 0.001;
  const out = ac.createGain();
  out.gain.value = Math.min(1, volume);
  out.connect(ac.destination);

  switch (kind) {
    // Soft key press.
    case "tick": {
      burst(ac, out, t, { dur: 0.018, freq: 3200, gain: 0.12, q: 1.2 });
      break;
    }
    // Play / pause: latch + transport thud.
    case "clunk": {
      burst(ac, out, t, { dur: 0.025, freq: 1800, gain: 0.14, q: 0.9 });
      thump(ac, out, t + 0.006, { dur: 0.09, from: 140, gain: 0.32, to: 55 });
      burst(ac, out, t + 0.05, { dur: 0.03, freq: 900, gain: 0.06, q: 1.5 });
      break;
    }
    // Tiny wheel tick.
    case "detent": {
      burst(ac, out, t, { dur: 0.008, freq: 5200, gain: 0.08, q: 2.5 });
      break;
    }
    // Light click.
    default: {
      burst(ac, out, t, { dur: 0.012, freq: 2400, gain: 0.07, q: 1.8 });
      thump(ac, out, t, { dur: 0.02, from: 900, gain: 0.03, to: 600 });
    }
  }
  setTimeout(() => out.disconnect(), 250);
};

export interface PlayerLevel {
  muted: boolean;
  volume: number;
}

/**
 * Per-player controller: knows the preference and the player level,
 * and refuses to make a sound while the player is muted.
 */
export class KeySounds {
  enabled = false;
  readonly #level: () => PlayerLevel;

  constructor(level: () => PlayerLevel) {
    this.#level = level;
  }

  set(on: boolean) {
    this.enabled = on;
    writeKeySoundsPref(on);
  }

  play(kind: KeySound) {
    if (!this.enabled) {
      return;
    }
    const { muted, volume } = this.#level();
    if (muted || volume === 0) {
      return;
    }
    playKeySound(kind, 0.4 + 0.6 * volume);
  }
}
