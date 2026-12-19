// vidcn browser adapter for Valerio Donfrancesco’s Red Thread.
import '@videojs/html/video/player';
import type { VideoPlayerElement } from '@videojs/html/video';
import './video/skin';
import { redThreadSkinTemplate } from './video/skin-template';

export interface RedThreadTrack {
  src: string;
  kind: TextTrackKind;
  label?: string;
  srclang?: string;
  default?: boolean;
}

export interface RedThreadPlayerOptions {
  src: string;
  poster?: string;
  /** Chapters become knots on the thread; a `metadata` track labelled `thumbnails` feeds the hanging preview. */
  tracks?: readonly RedThreadTrack[];
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** The thread colour, written to `--media-accent-color`. Defaults to #ff4530. */
  accent?: string;
}

/** Import in the browser and call the returned function when the host unmounts. */
export function mountRedThreadPlayer(
  host: HTMLElement,
  { src, poster, tracks = [], crossOrigin, accent }: RedThreadPlayerOptions,
): () => void {
  const doc = host.ownerDocument;
  const player: VideoPlayerElement = doc.createElement('video-player');
  player.className = 'red-thread-player';
  player.innerHTML = redThreadSkinTemplate();

  const container = player.querySelector('media-container')!;
  const media = container.querySelector('video')!;
  if (accent) player.style.setProperty('--media-accent-color', accent);
  if (poster) player.setAttribute('poster', poster);
  if (crossOrigin) media.crossOrigin = crossOrigin;
  for (const input of tracks) {
    const track = doc.createElement('track');
    track.kind = input.kind;
    if (input.label) track.label = input.label;
    if (input.srclang) track.srclang = input.srclang;
    track.default = input.default ?? false;
    track.src = input.src;
    media.append(track);
  }
  media.src = src;

  // <red-thread> starts its canvas, frame loop and listeners on connect and stops them all on disconnect.
  host.append(player);
  return () => {
    player.remove();
    player.destroy();
    media.pause();
    media.removeAttribute('src');
    media.load();
  };
}
