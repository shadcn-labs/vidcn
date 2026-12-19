// vidcn browser adapter for Ammar Yasir’s Slate.
import '@videojs/html/video/player';
import type { VideoPlayerElement } from '@videojs/html/video';
import { loadSlateFonts } from './video/skin';
import { slateSkinTemplate } from './video/skin-template';

export interface SlateTrack {
  src: string;
  kind: TextTrackKind;
  label?: string;
  srclang?: string;
  default?: boolean;
}

export interface SlatePlayerOptions {
  src: string;
  poster?: string;
  /** Chalked on the opening slate and shown on the camera tape. */
  title?: string;
  /** A `chapters` track drives the SCENE cell and splits the film-strip timeline into shots. */
  tracks?: readonly SlateTrack[];
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** Restyles the production-yellow accent. */
  accent?: string;
  /** Load Archivo, JetBrains Mono, and Permanent Marker from Google Fonts. Defaults to `true`. */
  fonts?: boolean;
}

let nextInstance = 0;

/** Import in the browser and call the returned function when the host unmounts. */
export function mountSlatePlayer(host: HTMLElement, options: SlatePlayerOptions): () => void {
  const doc = host.ownerDocument;
  const player: VideoPlayerElement = doc.createElement('video-player');
  player.className = 'slate-player';
  player.innerHTML = slateSkinTemplate(++nextInstance);

  const container = player.querySelector('media-container')!;
  const media = container.querySelector('video')!;
  if (options.poster) player.setAttribute('poster', options.poster);
  if (options.title) player.setAttribute('content-title', options.title);
  if (options.accent) container.style.setProperty('--media-accent-color', options.accent);
  if (options.crossOrigin) media.crossOrigin = options.crossOrigin;
  for (const input of options.tracks ?? []) {
    const track = doc.createElement('track');
    track.kind = input.kind;
    if (input.label) track.label = input.label;
    if (input.srclang) track.srclang = input.srclang;
    track.default = input.default ?? false;
    track.src = input.src;
    media.append(track);
  }
  media.src = options.src;
  if (options.fonts ?? true) loadSlateFonts(doc);

  host.append(player);
  return () => {
    player.remove();
    player.destroy();
    media.pause();
    media.removeAttribute('src');
    media.load();
  };
}
