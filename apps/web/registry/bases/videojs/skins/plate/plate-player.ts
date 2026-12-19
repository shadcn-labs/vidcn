// vidcn browser adapter for Alexandru Trofaniuc’s Plate.
import '@videojs/html/video/player';
import type { VideoPlayerElement } from '@videojs/html/video';
import './video/skin';
import { plateSkinTemplate } from './video/skin-template';

/** A built-in theme. `auto` follows the system: night when dark, blueprint when light. */
export type PlateTheme = 'night' | 'blueprint' | 'signal' | 'auto';

/** The languages Plate ships its own labels for. Without one, the player follows the page's `lang`. */
export type PlateLocale = 'en' | 'de' | 'fr' | 'es' | 'ro' | 'ru' | 'ar';

export interface PlatePlayerOptions {
  src: string;
  poster?: string;
  /** Shown in the plate's head. */
  title?: string;
  /** A WebVTT chapters file; each cue becomes an entry in the index and a mark on the ruler. */
  chapters?: string;
  theme?: PlateTheme;
  locale?: PlateLocale;
}

/** Import in the browser and call the returned function when the host unmounts. */
export function mountPlatePlayer(
  host: HTMLElement,
  { src, poster, title, chapters, theme, locale }: PlatePlayerOptions,
): () => void {
  const doc = host.ownerDocument;
  const player: VideoPlayerElement = doc.createElement('video-player');
  player.className = 'plate-player';
  player.innerHTML = plateSkinTemplate;
  if (poster) player.setAttribute('poster', poster);
  if (title) player.setAttribute('content-title', title);
  // The theme goes on the player, so an explicit night also resets a theme set on an ancestor.
  if (theme) player.dataset.plateTheme = theme;

  const media = player.querySelector('video')!;
  if (chapters) {
    const track = doc.createElement('track');
    track.kind = 'chapters';
    track.label = 'Chapters';
    track.srclang = 'en';
    track.src = chapters;
    track.default = true;
    media.append(track);
  }
  media.src = src;

  // The i18n provider follows the page's lang unless a locale is given.
  const i18n = doc.createElement('media-i18n');
  i18n.className = 'plate-i18n';
  if (locale) i18n.lang = locale;
  i18n.append(player);
  host.append(i18n);

  return () => {
    i18n.remove();
    player.destroy();
    media.pause();
    media.removeAttribute('src');
    media.load();
  };
}
