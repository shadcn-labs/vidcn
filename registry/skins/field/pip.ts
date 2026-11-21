/*
 * FIELD — Document Picture-in-Picture (SPEC §11, Figma reference/08-pip.png)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for VideoCN: native-video capture, native fallback, and teardown.
 *
 * Chrome / Edge desktop: the PiP key (and P) opens a 400 × 225 window with
 * FIELD keys — back to tab, close, −10, play, +10 — and a 4px progress rail.
 * The window shows a live mirror of the player (captureStream), so the real
 * <video> and Video.js stay where they are and keep the audio. Everywhere
 * else (Safari, Firefox, phones) the browser's own PiP is used.
 */
import type { KeySounds } from './sounds';

type DocPiP = { requestWindow: (options: { width: number; height: number }) => Promise<Window> };

export function mountDocPip(root: HTMLElement, media: HTMLVideoElement, sounds: KeySounds, signal: AbortSignal): void {
  const page = root.ownerDocument;
  const pageWindow = page.defaultView as (Window & { documentPictureInPicture?: DocPiP }) | null;
  const dpip = pageWindow?.documentPictureInPicture;
  const pipKey = root.querySelector<HTMLElement>('media-pip-button');
  const source = media as HTMLVideoElement & { captureStream?: () => MediaStream };
  if (!dpip || !pipKey || !source.captureStream) return; // Video.js handles native PiP
  const usable = () => matchMedia('(pointer: fine)').matches;

  let win: Window | null = null;
  let opening = false;
  let release: (() => void) | undefined;

  const close = () => {
    const popup = win;
    release?.();
    popup?.close();
    if (popup && !signal.aborted) pageWindow?.focus();
  };
  signal.addEventListener('abort', close, { once: true });

  const renderWindow = (w: Window, stream: MediaStream) => {
    const listeners = new AbortController();
    let idle = 0;
    release = () => {
      listeners.abort();
      w.clearTimeout(idle);
      stream.getTracks().forEach((track) => track.stop());
      win = null;
      release = undefined;
      root.removeAttribute('data-field-docpip');
    };
    w.addEventListener('pagehide', () => {
      release?.();
      if (!signal.aborted) pageWindow?.focus();
    }, { once: true, signal: listeners.signal });
    const doc = w.document;

    // Use the original URLs for linked sheets; their relative assets remain relative to the sheet.
    const base = doc.createElement('base');
    base.href = page.baseURI;
    doc.head.append(base);
    for (const sheet of Array.from(page.styleSheets)) {
      if (sheet.href) {
        const link = doc.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        doc.head.append(link);
      } else {
        const style = doc.createElement('style');
        style.textContent = Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n');
        doc.head.append(style);
      }
    }
    doc.title = 'FIELD';
    doc.body.style.margin = '0';
    doc.body.style.background = '#000';

    const wrap = doc.createElement('div');
    wrap.className = 'field field-pipwin';
    wrap.dataset.fieldTheme = root.dataset.fieldTheme ?? 'putty';
    wrap.setAttribute('style', root.getAttribute('style') ?? '');
    wrap.innerHTML = `
      <video class="field-pipwin-video" muted playsinline autoplay></video>
      <button type="button" class="field-key field-key-icon field-pipwin-back" aria-label="Back to tab"><span class="field-icon" data-icon="pip"></span></button>
      <button type="button" class="field-key field-key-icon field-pipwin-close" aria-label="Close"><span class="field-icon" data-icon="close"></span></button>
      <div class="field-pipwin-row">
        <button type="button" class="field-key" data-seek="-10" aria-label="Back 10 seconds">−10</button>
        <button type="button" class="field-key field-play" aria-label="Play">
          <span class="field-icon" data-icon="pause"></span>
          <span class="field-icon" data-icon="play"></span>
          <span class="field-icon" data-icon="replay"></span>
        </button>
        <button type="button" class="field-key" data-seek="10" aria-label="Forward 10 seconds">+10</button>
      </div>
      <div class="field-pipwin-rail" aria-hidden="true"></div>`;
    doc.body.append(wrap);

    // live mirror of the player
    const video = wrap.querySelector<HTMLVideoElement>('.field-pipwin-video')!;
    video.srcObject = stream;
    void video.play().catch(() => {});

    const play = wrap.querySelector<HTMLElement>('.field-play')!;
    const sync = () => {
      play.toggleAttribute('data-paused', media.paused);
      play.toggleAttribute('data-ended', media.ended);
      play.setAttribute('aria-label', media.ended ? 'Replay' : media.paused ? 'Play' : 'Pause');
      const d = media.duration;
      wrap.style.setProperty('--field-progress', Number.isFinite(d) && d > 0 ? `${(media.currentTime / d) * 100}%` : '0%');
    };
    const events = ['play', 'pause', 'ended', 'timeupdate', 'seeked'];
    events.forEach((ev) => media.addEventListener(ev, sync, { signal: listeners.signal }));
    sync();

    const toggle = () => {
      if (media.paused || media.ended) void media.play();
      else media.pause();
      sounds.play('clunk');
    };
    const seek = (d: number) => {
      const dur = Number.isFinite(media.duration) ? media.duration : Infinity;
      media.currentTime = Math.max(0, Math.min(dur, media.currentTime + d));
      sounds.play('tick');
    };
    play.addEventListener('click', toggle);
    wrap.querySelectorAll<HTMLElement>('[data-seek]').forEach((b) => b.addEventListener('click', () => seek(Number(b.dataset.seek))));
    wrap.querySelector('.field-pipwin-back')!.addEventListener('click', () => {
      sounds.play('tick');
      close(); // back to the tab, still playing
    });
    wrap.querySelector('.field-pipwin-close')!.addEventListener('click', () => {
      media.pause();
      close();
    });
    doc.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'k' || e.key === 'K') (e.preventDefault(), toggle());
      else if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowLeft') seek(-10);
      else if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight') seek(10);
      else if (e.key === 'Escape') close();
    });

    // keys show on pointer movement, fade after 2 s (opacity only)
    const wake = () => {
      wrap.setAttribute('data-awake', '');
      w.clearTimeout(idle);
      idle = w.setTimeout(() => wrap.removeAttribute('data-awake'), 2000);
    };
    doc.addEventListener('pointermove', wake);
    doc.addEventListener('keydown', wake);
    wake();

    root.setAttribute('data-field-docpip', '');
  };

  const open = async () => {
    if (opening) return;
    opening = true;
    let stream: MediaStream | undefined;
    try {
      stream = source.captureStream!();
      if (!stream.getVideoTracks().length) throw new Error('No video track to mirror');
      for (const track of stream.getAudioTracks()) {
        stream.removeTrack(track);
        track.stop();
      }
      const stopPendingCapture = () => stream?.getTracks().forEach((track) => track.stop());
      signal.addEventListener('abort', stopPendingCapture, { once: true });
      let popup: Window;
      try {
        popup = await dpip.requestWindow({ width: 400, height: 225 });
      } finally {
        signal.removeEventListener('abort', stopPendingCapture);
      }
      if (signal.aborted) {
        popup.close();
        return;
      }
      win = popup;
      renderWindow(popup, stream);
    } catch {
      if (win) close();
      else stream?.getTracks().forEach((track) => track.stop());
      if (!signal.aborted) void media.requestPictureInPicture?.().catch(() => {});
    } finally {
      opening = false;
    }
  };
  const toggleWindow = () => (win ? close() : void open());

  // PiP key (and the More / Settings row that proxies it): open the FIELD window instead
  root.addEventListener(
    'click',
    (e) => {
      if (!usable() || !pipKey.contains(e.target as Node)) return;
      if (pipKey.hasAttribute('data-pip') || pipKey.hasAttribute('data-disabled')) return;
      e.stopPropagation();
      e.preventDefault();
      toggleWindow();
    },
    { capture: true, signal },
  );
  // P
  root.addEventListener(
    'keydown',
    (e) => {
      if ((e.key !== 'p' && e.key !== 'P') || e.metaKey || e.ctrlKey || e.altKey || !usable()) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return;
      if (pipKey.hasAttribute('data-pip') || pipKey.hasAttribute('data-disabled')) return;
      e.stopPropagation();
      e.preventDefault();
      toggleWindow();
    },
    { capture: true, signal },
  );
  // state 17 "Bring it back here"
  root.addEventListener('field-pip-close', close, { signal });
}
