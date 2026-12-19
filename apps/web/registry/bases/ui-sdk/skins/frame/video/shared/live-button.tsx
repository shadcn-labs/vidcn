// UI SDK variant: a UI SDK button that jumps to the live edge.
import { selectBuffer, selectLive, selectPlayback, selectTime, usePlayer } from '@videojs/react';

import { attempt, Button, flag } from './button';

export function LiveButton() {
  const live = usePlayer(selectLive);
  const time = usePlayer(selectTime);
  const buffer = usePlayer(selectBuffer);
  const playback = usePlayer(selectPlayback);
  if (!time || !playback) return null;

  const edge = buffer?.seekable.at(-1)?.[1] ?? time.duration;
  const atEdge = live ? time.currentTime >= live.liveEdgeStart : false;

  return (
    <Button
      aria-label="Go to live"
      className={'media-live-button'}
      data-live-edge={flag(atEdge)}
      onClick={async () => {
        await attempt(() => time.seek(edge));
        await attempt(playback.play);
      }}
    >
      <div aria-hidden="true" className={'media-live-button-dot'} />
      Live
    </Button>
  );
}
