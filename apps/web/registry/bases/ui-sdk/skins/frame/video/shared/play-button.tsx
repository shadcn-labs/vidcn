// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a UI SDK button that reads and drives playback from the player store.

import { usePlayer } from '@videojs/react/video';
import type { ClassValue } from 'clsx';

import { cn } from '../../resolve-class-name';
import {
  PauseIcon as PauseIconPrimitive,
  PlayIcon as PlayIconPrimitive,
  RestartIcon as RestartIconPrimitive,
} from '../icons';

import { attempt, Button, flag } from './button';
import { ButtonTooltip } from './tooltip';
import { BufferingIndicator } from './video-feedback';

export function PlayButton({
  className,
  iconClassName,
  tooltip = true,
}: { className?: string; iconClassName?: ClassValue; tooltip?: boolean } = {}) {
  const state = usePlayer((s) => ({
    ended: s.ended,
    pause: s.pause,
    paused: s.paused,
    play: s.play,
    seek: s.seek,
    started: s.started,
  }));
  let label = state.paused ? 'Play' : 'Pause';
  if (state.ended) label = 'Replay';

  const toggle = async () => {
    if (state.ended) {
      await attempt(() => state.seek(0));
      await attempt(state.play);
    } else if (state.paused) {
      await attempt(state.play);
    } else {
      state.pause();
    }
  };

  return (
    <ButtonTooltip
      disabled={!tooltip}
      label={label}
      shortcut="k"
      trigger={
        <Button
          aria-label={label}
          className={cn('media-play-button', className)}
          data-ended={flag(state.ended)}
          data-paused={flag(state.paused)}
          data-started={flag(state.started)}
          onClick={toggle}
        />
      }
    >
      <RestartIconPrimitive className={cn('media-button-icon-base', 'media-play-button-restart-icon', iconClassName)} />
      <PlayIconPrimitive className={cn('media-button-icon-base', 'media-play-button-play-icon', iconClassName)} />
      <PauseIconPrimitive className={cn('media-button-icon-base', 'media-play-button-pause-icon', iconClassName)} />
    </ButtonTooltip>
  );
}

export function AudioPlayButton() {
  return (
    <div className={'media-play-button-audio'}>
      <PlayButton />
      <BufferingIndicator className={'media-play-button-buffering'} />
    </div>
  );
}
