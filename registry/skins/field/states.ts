/*
 * FIELD — states + fallbacks (SPEC §10)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for VideoCN: native media states and disposable listeners.
 *
 * Pause shelf (Figma 174:809 / 174:922) and phone pause sheet, seek / mute
 * bubbles from their key, ended, error, picture-in-picture, live / behind
 * live, no captions. Everything is driven by attributes on the player root.
 */
import type { Chapter } from './scrub';
import type { KeySounds } from './sounds';
import { showKeyBubble, hideKeyBubble } from './bubble';
import type { FieldScope } from './scope';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export type StatesApi = {
  syncShelf: () => void;
  isLive: () => boolean;
  behindLive: () => number;
};

export function mountStates(
  root: HTMLElement,
  media: HTMLMediaElement,
  sounds: KeySounds,
  getChapters: () => Chapter[],
  scope: FieldScope,
): StatesApi {
  const { signal } = scope;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s);
  const bigplay = $('.field-bigplay');

  /* ---------- Key bubbles: +10s → 01:33 / Muted · tap to unmute (states 04, 06) ---------- */
  const showBubble = (anchor: HTMLElement | null, text: string, persist = false) => showKeyBubble(root, anchor, text, persist);
  const hideBubble = () => hideKeyBubble(root);
  const seekBubble = (dir: 1 | -1, persist = false) => {
    const d = Number.isFinite(media.duration) ? media.duration : Infinity;
    const to = Math.max(0, Math.min(d, media.currentTime + dir * 10));
    showBubble($(`media-seek-button[seconds="${dir > 0 ? 10 : -10}"]`), `${dir > 0 ? '+' : '−'}10s → ${mmss(to)}`, persist);
  };
  const muteBubble = (persist = false) => showBubble($('.field-vol'), 'Muted · tap to unmute', persist);

  // which seek did a person ask for? (click on ±10, or J / L / ← / →)
  root.addEventListener('click', (e) => {
    const k = (e.target as Element).closest?.('media-seek-button');
    if (k && root.contains(k)) seekBubble(Number(k.getAttribute('seconds')) > 0 ? 1 : -1);
  });
  root.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.('[role="slider"], [role="menu"], .field-tray, .field-shelf')) return;
    if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight') seekBubble(1);
    if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowLeft') seekBubble(-1);
  });
  let lastInput = 0;
  root.addEventListener('pointerdown', () => (lastInput = performance.now()), true);
  root.addEventListener('keydown', () => (lastInput = performance.now()), true);
  let wasMuted = media.muted;
  media.addEventListener('volumechange', () => {
    const nowMuted = media.muted || media.volume === 0;
    if (nowMuted && !wasMuted && performance.now() - lastInput < 600 && !root.hasAttribute('data-field-wheel') && !root.hasAttribute('data-field-ios-hint')) muteBubble();
    if (!nowMuted && wasMuted) hideBubble();
    wasMuted = nowMuted;
  }, { signal });

  /* ---------- Pause shelf (XL/M); touch uses the More sheet ---------- */
  const shelf = $('.field-shelf');
  const chaptersBox = $('.field-shelf-chapters');
  const list = $('.field-shelf-list');
  const jumps = $('.field-shelf-jumps');
  let dismissed = false;
  let builtFor = '';

  const buildChapters = () => {
    const chapters = getChapters();
    const key = chapters.map((c) => c.start).join(',');
    if (!list || key === builtFor) return;
    builtFor = key;
    list.replaceChildren(
      ...chapters.map((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'field-shelf-chapter';
        b.dataset.start = String(c.start);
        b.innerHTML = `<span class="field-shelf-n">${i + 1}</span><span class="field-shelf-title"></span><span class="field-shelf-time">${mmss(c.start)}</span>`;
        b.querySelector('.field-shelf-title')!.textContent = c.title || `Chapter ${i + 1}`;
        b.addEventListener('click', () => {
          media.currentTime = c.start;
          void media.play();
        });
        return b;
      }),
    );
  };

  const syncShelf = () => {
    if (!shelf) return;
    const started = bigplay?.hasAttribute('data-started') ?? false;
    const paused = media.paused;
    const ended = media.ended || bigplay?.hasAttribute('data-ended');
    const size = root.getAttribute('data-field-size');
    const blocked =
      root.hasAttribute('data-field-error') ||
      root.hasAttribute('data-field-pip') ||
      root.hasAttribute('data-field-scrubbing');
    const want = paused && started && !ended && !dismissed && !blocked;
    // touch: pause shows only the big centred key; chapters live in the More sheet
    const touch = matchMedia('(pointer: coarse)').matches;

    const show = want && !touch && (size === 'xl' || size === 'm');

    const chapters = getChapters();
    const hasChapters = chapters.length > 1;
    if (hasChapters) buildChapters();
    if (chaptersBox) chaptersBox.hidden = !hasChapters;
    if (jumps) jumps.hidden = hasChapters;
    const t = media.currentTime;
    list?.querySelectorAll<HTMLElement>('.field-shelf-chapter').forEach((b, i) => {
      const c = chapters[i];
      b.toggleAttribute('data-current', !!c && t >= c.start && t < c.end);
    });

    root.toggleAttribute('data-field-shelf', show);
  };
  for (const ev of ['pause', 'play', 'playing', 'seeked', 'ended', 'loadedmetadata']) media.addEventListener(ev, syncShelf, { signal });
  media.addEventListener('play', () => (dismissed = false), { signal });
  scope.observe(root, { attributes: true, attributeFilter: ['data-field-size', 'data-field-error', 'data-field-pip', 'data-field-scrubbing'] }, syncShelf);

  $('.field-shelf-restart')?.addEventListener('click', () => {
    media.currentTime = 0;
    void media.play();
  });
  jumps?.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((b) =>
    b.addEventListener('click', () => {
      const d = Number.isFinite(media.duration) ? media.duration : Infinity;
      media.currentTime = Math.max(0, Math.min(d, media.currentTime + Number(b.dataset.jump)));
      sounds.play('tick');
      syncShelf();
    }),
  );
  const dismiss = () => {
    dismissed = true;
    syncShelf();
  };
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !root.hasAttribute('data-field-shelf')) return;
    if (root.hasAttribute('data-field-wheel') || root.querySelector('.field-menu:popover-open')) return;
    dismiss();
  });
  shelf?.addEventListener('keydown', (e) => e.key === 'Escape' && dismiss());

  /* ---------- Ended (12): "Watch again?" ---------- */
  const endedBox = $('.field-ended');
  const syncEnded = () => {
    const ended = media.ended;
    if (endedBox) endedBox.hidden = !ended;
    root.toggleAttribute('data-field-ended', ended);
  };
  for (const ev of ['ended', 'play', 'seeking', 'emptied']) media.addEventListener(ev, syncEnded, { signal });

  /* ---------- Error (13): one action, controls dim ---------- */
  const errorBox = $('.field-error');
  const setError = (on: boolean) => {
    root.toggleAttribute('data-field-error', on);
    if (errorBox) errorBox.hidden = !on;
    if (on) $('.field-error-retry')?.focus({ preventScroll: true });
  };
  media.addEventListener('error', () => setError(true), { signal });
  $('.field-error-retry')?.addEventListener('click', () => {
    const t = media.currentTime;
    setError(false);
    media.addEventListener('loadedmetadata', () => (media.currentTime = t), { once: true, signal });
    media.load();
    void media.play();
  });

  /* ---------- Picture-in-picture (17) ---------- */
  const pipKey = $('media-pip-button');
  const pipNote = $('.field-pipnote');
  const syncPip = () => {
    const on = pipKey?.hasAttribute('data-pip') || root.hasAttribute('data-field-docpip');
    root.toggleAttribute('data-field-pip', !!on);
    if (pipNote) pipNote.hidden = !on;
  };
  if (pipKey) scope.observe(pipKey, { attributes: true, attributeFilter: ['data-pip'] }, syncPip);
  scope.observe(root, { attributes: true, attributeFilter: ['data-field-docpip'] }, syncPip);
  $('.field-pip-back')?.addEventListener('click', () => {
    if (root.hasAttribute('data-field-docpip')) root.dispatchEvent(new CustomEvent('field-pip-close'));
    else if (pipKey?.hasAttribute('data-pip')) pipKey.click();
  });

  /* ---------- Live (14) / behind live (15) ---------- */
  const isLive = () => media.duration === Infinity;
  const liveEdge = () => (media.seekable?.length ? media.seekable.end(media.seekable.length - 1) : media.currentTime);
  const behindLive = () => Math.max(0, liveEdge() - media.currentTime);
  const golive = $('.field-golive');
  const syncLive = () => {
    const live = isLive();
    const behind = live && behindLive() > 10;
    root.toggleAttribute('data-field-live', live);
    root.toggleAttribute('data-field-behind', behind);
    if (golive) golive.hidden = !behind;
  };
  for (const ev of ['durationchange', 'timeupdate', 'seeked', 'loadedmetadata']) media.addEventListener(ev, syncLive, { signal });
  golive?.addEventListener('click', () => {
    media.currentTime = liveEdge();
    void media.play();
  });

  /* ---------- No captions (09): key stays, dimmed, and says why ---------- */
  const syncCaptions = () => {
    const none = !Array.from(media.textTracks).some((t) => t.kind === 'captions' || t.kind === 'subtitles');
    root.toggleAttribute('data-field-no-captions', none);
  };
  media.textTracks.addEventListener('addtrack', syncCaptions, { signal });
  media.textTracks.addEventListener('removetrack', syncCaptions, { signal });
  media.addEventListener('loadedmetadata', syncCaptions, { signal });
  syncEnded();
  syncPip();
  syncLive();
  syncCaptions();
  syncShelf();

  return { syncShelf, isLive, behindLive };
}
