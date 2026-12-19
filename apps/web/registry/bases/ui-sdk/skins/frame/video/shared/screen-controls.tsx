// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: UI SDK toggles for remote playback, picture-in-picture and fullscreen.

import { usePlayer } from '@videojs/react/video';

import { cn } from '../../resolve-class-name';
import {
  AirPlayEnterIcon as AirPlayEnterIconPrimitive,
  AirPlayExitIcon as AirPlayExitIconPrimitive,
  FullscreenEnterIcon as FullscreenEnterIconPrimitive,
  FullscreenExitIcon as FullscreenExitIconPrimitive,
  PipEnterIcon as PipEnterIconPrimitive,
  PipExitIcon as PipExitIconPrimitive,
} from '../icons';

import { attempt, flag, Toggle } from './button';
import { ButtonTooltip } from './tooltip';

/** AirPlay and Chromecast both go through the browser's remote playback prompt. */
function RemotePlaybackButton() {
  const remote = usePlayer((s) => ({
    availability: s.remotePlaybackAvailability,
    prompt: s.promptRemotePlayback,
    state: s.remotePlaybackState,
  }));
  if (remote.availability !== 'available') return null;
  const connected = remote.state === 'connected';
  const label = connected ? 'Stop casting' : 'Cast';

  return (
    <ButtonTooltip
      label={label}
      trigger={
        <Toggle
          aria-label={label}
          className={'media-airplay-button'}
          data-airplay-state={remote.state}
          onPressedChange={() => attempt(remote.prompt)}
          pressed={connected}
        />
      }
    >
      <AirPlayEnterIconPrimitive className={cn('media-button-icon', 'media-airplay-button-enter-icon')} />
      <AirPlayExitIconPrimitive className={cn('media-button-icon', 'media-airplay-button-exit-icon')} />
    </ButtonTooltip>
  );
}

function PiPButton() {
  const pip = usePlayer((s) => ({
    active: s.isPictureInPicture,
    availability: s.pictureInPictureAvailability,
    enter: s.requestPictureInPicture,
    exit: s.exitPictureInPicture,
  }));
  if (pip.availability === 'unsupported') return null;
  const label = pip.active ? 'Exit picture-in-picture' : 'Enter picture-in-picture';

  return (
    <ButtonTooltip
      label={label}
      shortcut="i"
      trigger={
        <Toggle
          aria-label={label}
          className={'media-pip-button'}
          data-pip={flag(pip.active)}
          disabled={pip.availability !== 'available'}
          onPressedChange={() => attempt(pip.active ? pip.exit : pip.enter)}
          pressed={pip.active}
        />
      }
    >
      <PipEnterIconPrimitive className={cn('media-button-icon', 'media-pip-button-enter-icon')} />
      <PipExitIconPrimitive className={cn('media-button-icon', 'media-pip-button-exit-icon')} />
    </ButtonTooltip>
  );
}

function FullscreenButton() {
  const fs = usePlayer((s) => ({
    active: s.isFullscreen,
    availability: s.fullscreenAvailability,
    enter: s.requestFullscreen,
    exit: s.exitFullscreen,
  }));
  const label = fs.active ? 'Exit fullscreen' : 'Enter fullscreen';

  return (
    <ButtonTooltip
      label={label}
      shortcut="f"
      trigger={
        <Toggle
          aria-label={label}
          className={'media-fullscreen-button'}
          data-fullscreen={flag(fs.active)}
          disabled={fs.availability !== 'available'}
          onPressedChange={() => attempt(fs.active ? fs.exit : fs.enter)}
          pressed={fs.active}
        />
      }
    >
      <FullscreenEnterIconPrimitive className={cn('media-button-icon', 'media-fullscreen-button-enter-icon')} />
      <FullscreenExitIconPrimitive className={cn('media-button-icon', 'media-fullscreen-button-exit-icon')} />
    </ButtonTooltip>
  );
}

export function ScreenControls() {
  return (
    <>
      <RemotePlaybackButton />
      <PiPButton />
      <FullscreenButton />
    </>
  );
}
