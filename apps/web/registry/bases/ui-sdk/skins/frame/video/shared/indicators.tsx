// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import { CoreStatusIndicator, CoreVolumeIndicator } from '../../../lib/core-behaviors';
import {
  CaptionsOnIcon as CaptionsOnIconPrimitive,
  CaptionsOffIcon as CaptionsOffIconPrimitive,
  FullscreenEnterIcon as FullscreenEnterIconPrimitive,
  FullscreenExitIcon as FullscreenExitIconPrimitive,
  PipEnterIcon as PipEnterIconPrimitive,
  PipExitIcon as PipExitIconPrimitive,
  VolumeHighIcon as VolumeHighIconPrimitive,
  VolumeLowIcon as VolumeLowIconPrimitive,
  VolumeOffIcon as VolumeOffIconPrimitive,
} from '../icons';
import type { ReactNode } from 'react';

import { cn } from '../../resolve-class-name';

const STATUS_ACTIONS = ['toggleSubtitles', 'toggleFullscreen', 'togglePictureInPicture'] as const;

/**
 * Transient feedback stacks above the title and below the controls, and never takes pointer input. The whole group is
 * hidden from assistive technology: `StatusAnnouncer` already speaks these same events, so exposing both would announce
 * every one of them twice.
 */
export function Indicators({ children }: { children?: ReactNode } = {}) {
  return (
    <div aria-hidden="true" className={'media-indicator-group'}>
      <VolumeIndicator />
      <StatusIndicator />
      {children}
    </div>
  );
}

function StatusIndicator() {
  return (
    <CoreStatusIndicator actions={STATUS_ACTIONS} className={cn('media-indicator', 'media-status-indicator')}>
      <CaptionsOnIconPrimitive
        className={cn('media-status-indicator-icon', 'media-status-indicator-captions-on-icon')}
      />
      <CaptionsOffIconPrimitive
        className={cn('media-status-indicator-icon', 'media-status-indicator-captions-off-icon')}
      />
      <FullscreenEnterIconPrimitive
        className={cn('media-status-indicator-icon', 'media-status-indicator-fullscreen-enter-icon')}
      />
      <FullscreenExitIconPrimitive
        className={cn('media-status-indicator-icon', 'media-status-indicator-fullscreen-exit-icon')}
      />
      <PipEnterIconPrimitive className={cn('media-status-indicator-icon', 'media-status-indicator-pip-enter-icon')} />
      <PipExitIconPrimitive className={cn('media-status-indicator-icon', 'media-status-indicator-pip-exit-icon')} />
    </CoreStatusIndicator>
  );
}

function VolumeIndicator() {
  return (
    <CoreVolumeIndicator
      className={cn('media-indicator', 'media-volume-indicator')}
      fillClassName={'media-volume-indicator-fill'}
      valueClassName={'media-volume-indicator-value'}
    >
      <VolumeHighIconPrimitive className={cn('media-volume-indicator-icon', 'media-volume-indicator-high-icon')} />
      <VolumeLowIconPrimitive className={cn('media-volume-indicator-icon', 'media-volume-indicator-low-icon')} />
      <VolumeOffIconPrimitive className={cn('media-volume-indicator-icon', 'media-volume-indicator-off-icon')} />
    </CoreVolumeIndicator>
  );
}
