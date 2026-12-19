// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a UI SDK toggle bound to the player's subtitles.

import { usePlayer } from '@videojs/react/video';

import { cn } from '../../resolve-class-name';
import { CaptionsOffIcon as CaptionsOffIconPrimitive, CaptionsOnIcon as CaptionsOnIconPrimitive } from '../icons';

import { flag, Toggle } from './button';
import { ButtonTooltip } from './tooltip';

export function CaptionsToggle() {
  const { showing, toggle, tracks } = usePlayer((s) => ({
    showing: s.subtitlesShowing,
    toggle: s.toggleSubtitles,
    tracks: s.textTrackList,
  }));
  const available = tracks.some((track) => track.kind === 'captions' || track.kind === 'subtitles');
  const label = showing ? 'Disable captions' : 'Enable captions';

  return (
    <ButtonTooltip
      label={available ? label : 'No captions'}
      shortcut={available ? 'c' : undefined}
      trigger={
        <Toggle
          aria-label={label}
          className={'media-captions-button'}
          data-active={flag(showing)}
          data-availability={available ? 'available' : 'unavailable'}
          disabled={!available}
          focusableWhenDisabled
          onPressedChange={(pressed) => toggle(pressed)}
          pressed={showing}
        />
      }
    >
      <CaptionsOffIconPrimitive className={cn('media-button-icon', 'media-captions-button-off-icon')} />
      <CaptionsOnIconPrimitive className={cn('media-button-icon', 'media-captions-button-on-icon')} />
    </ButtonTooltip>
  );
}
