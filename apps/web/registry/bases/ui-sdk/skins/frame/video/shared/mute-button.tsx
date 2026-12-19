// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a UI SDK toggle that reads and drives the player's volume.

import { usePlayer } from '@videojs/react/video';
import { forwardRef } from 'react';

import { cn } from '../../resolve-class-name';
import { VolumeHighIcon as VolumeHighIconPrimitive, VolumeOffIcon as VolumeOffIconPrimitive } from '../icons';

import { flag, Toggle } from './button';
import type { ToggleProps } from './button';

export const MuteButton = forwardRef<HTMLButtonElement, Omit<ToggleProps, 'pressed' | 'onPressedChange'>>(
  function MuteButton({ className, ...props }, ref) {
    const { muted, setMuted, setVolume, volume } = usePlayer((s) => ({
      muted: s.muted,
      setMuted: s.setMuted,
      setVolume: s.setVolume,
      volume: s.volume,
    }));
    const silent = muted || volume === 0;
    let level = 'high';
    if (silent) level = 'off';
    else if (volume < 0.5) level = 'low';

    return (
      <Toggle
        aria-label={silent ? 'Unmute' : 'Mute'}
        className={cn('media-mute-button', className)}
        data-muted={flag(silent)}
        data-volume-level={level}
        onPressedChange={(pressed) => {
          setMuted(pressed);
          if (!pressed && volume === 0) setVolume(0.5);
        }}
        pressed={silent}
        ref={ref}
        {...props}
      >
        <VolumeOffIconPrimitive className={cn('media-button-icon', 'media-mute-button-off-icon')} />
        <VolumeHighIconPrimitive className={cn('media-button-icon', 'media-mute-button-high-icon')} />
      </Toggle>
    );
  }
);
