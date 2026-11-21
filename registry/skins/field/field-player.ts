import { mountField } from './field';
import { playerMarkup } from './markup';
import { FieldScope } from './scope';
import type { Theme } from './theme';

export interface FieldTrack {
  src: string;
  kind: TextTrackKind;
  label?: string;
  srclang?: string;
  default?: boolean;
}

export interface FieldPlayerOptions {
  src: string;
  poster?: string;
  title?: string;
  tracks?: readonly FieldTrack[];
  crossOrigin?: 'anonymous' | 'use-credentials';
  theme?: Theme;
  accent?: string;
}

let playerNumber = 0;

/** Mount one FIELD player on the client. Call the returned function to dispose it. */
export function mountFieldPlayer(host: HTMLElement, options: FieldPlayerOptions): () => void {
  const doc = host.ownerDocument;
  const template = doc.createElement('template');
  template.innerHTML = playerMarkup(++playerNumber);
  const player = template.content.querySelector<HTMLElement>('video-player')!;
  const root = player.querySelector<HTMLElement>('media-container')!;
  const media = root.querySelector('video')!;
  root.dataset.fieldTheme = options.theme ?? 'putty';
  if (options.accent) root.style.setProperty('--field-accent', options.accent);
  if (options.crossOrigin) media.crossOrigin = options.crossOrigin;
  if (options.poster) player.setAttribute('poster', options.poster);
  const title = options.title ?? 'Video';
  root.setAttribute('aria-label', title);
  for (const label of root.querySelectorAll('[data-field-title]')) label.textContent = title;
  for (const input of options.tracks ?? []) {
    const track = doc.createElement('track');
    track.kind = input.kind;
    if (input.label) track.label = input.label;
    if (input.srclang) track.srclang = input.srclang;
    track.default = input.default ?? false;
    track.src = input.src;
    media.append(track);
  }

  const scope = new FieldScope();
  function dispose() {
    if (scope.signal.aborted) return;
    scope.dispose();
    media.pause();
    player.remove();
    media.removeAttribute('src');
    media.load();
  }

  host.append(player);
  try {
    mountField(root, media, scope);
    media.src = options.src;
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}
