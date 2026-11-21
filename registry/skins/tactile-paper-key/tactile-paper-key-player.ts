// VideoCN browser adapter for Promopark Studio’s Tactile — Paper Key.
import '@videojs/html/video/player';
import type { VideoPlayerElement } from '@videojs/html/video';
import { connectTactileSkin } from './video/skin';
import { tactileSkinTemplate } from './video/skin-template';

let nextInstance = 0;

/** Import in the browser and call the returned function when the host unmounts. */
export function mountTactilePaperKeyPlayer(
  host: HTMLElement,
  { src, poster, glaze }: { src: string; poster?: string; glaze?: 'bone' | 'graphite' | 'stone' },
): () => void {
  const player: VideoPlayerElement = host.ownerDocument.createElement('video-player');
  player.className = 'tactile-paper-key-player';
  player.innerHTML = tactileSkinTemplate(++nextInstance);

  const container = player.querySelector('media-container')!;
  const media = container.querySelector('video')!;
  if (glaze) container.setAttribute('data-glaze', glaze);
  if (poster) player.setAttribute('poster', poster);
  media.src = src;

  host.append(player);
  const disconnect = connectTactileSkin(container, media);
  return () => {
    disconnect();
    player.remove();
    player.destroy();
    media.pause();
    media.removeAttribute('src');
    media.load();
  };
}
