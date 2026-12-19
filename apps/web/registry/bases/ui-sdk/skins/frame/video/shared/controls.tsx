// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import {
  CoreBufferingIndicator,
  CoreControlsContent,
  CoreControlsGroup,
  CoreTimeValue,
} from '../../../lib/core-behaviors';
import type { ReactNode } from 'react';

import { cn } from '../../resolve-class-name';

import { LiveButton } from './live-button';
import { ChapterLabel } from './chapter-label';
import { AudioPlayButton, PlayButton } from './play-button';
import { TimeSlider } from './time-slider';
import { VolumePopover } from './volume-popover';

export function ControlsRow({
  audio = false,
  captions,
  live = false,
  menu,
  rate,
  seekBackward,
  seekForward,
}: ControlsSlots & { audio?: boolean; live?: boolean; menu?: ReactNode } = {}) {
  return (
    <CoreControlsGroup className={'video-controls-row'}>
      <CoreControlsGroup className={cn('video-controls-group', 'video-controls-start')}>
        {audio ? <AudioPlayButton /> : <PlayButton />}
        {seekBackward}
        {seekForward}
        {live && <LiveButton />}
        {!audio && <VolumePopover />}
        {!live && (
          <div className={'media-time-group'}>
            <CoreTimeValue className={'media-time-toggle'} type="current" toggle />
            <CoreTimeValue className={'media-time-current-value'} type="current" />
            <span aria-hidden="true" className={'media-time-separator'}>/</span>
            <CoreTimeValue className={'media-time-duration-value'} type="duration" />
          </div>
        )}
        {!live && !audio && <ChapterLabel />}
      </CoreControlsGroup>

      <CoreControlsGroup className={'video-controls-group'}>
        {captions}
        {rate}
        {menu ?? (audio && <VolumePopover />)}
      </CoreControlsGroup>
    </CoreControlsGroup>
  );
}

export interface ControlsSlots {
  /** The captions toggle, supplied by the video presets because the audio presets have no text track feature. */
  captions?: ReactNode;
  /** The playback-rate control, supplied by the on-demand audio preset. */
  rate?: ReactNode;
  /** The skip-back control, supplied by the presets that have a timeline. */
  seekBackward?: ReactNode;
  /** The skip-forward control, supplied by the presets that have a timeline. */
  seekForward?: ReactNode;
}

export function ControlsContent({
  audio = false,
  captions,
  center = false,
  live = false,
  menu,
  rate,
  seekBackward,
  seekForward,
  top,
}: ControlsSlots & { audio?: boolean; center?: boolean; live?: boolean; menu?: ReactNode; top?: ReactNode } = {}) {
  return (
    <CoreControlsContent className={cn('video-controls-content', audio && 'audio-controls-content')}>
        {top && <CoreControlsGroup className={'video-controls-top'}>{top}</CoreControlsGroup>}
        {center && (
          <CoreBufferingIndicator className={'video-controls-buffering'}>
            <CoreControlsGroup className={'video-controls-center'}>
              {seekBackward}
              <PlayButton
                className={cn('video-controls-center-button', 'video-controls-center-play')}
                iconClassName={'video-controls-center-play-icon'}
                tooltip={false}
              />
              {seekForward}
            </CoreControlsGroup>
          </CoreBufferingIndicator>
        )}
        <div
          className={cn(
            'video-controls-bottom',
            audio && 'audio-controls-bottom',
            !audio && 'video-controls-video-bottom'
          )}
        >
          {!live && <TimeSlider audio={audio} />}
          <ControlsRow
            audio={audio}
            captions={captions}
            live={live}
            menu={menu}
            rate={rate}
            seekBackward={center ? undefined : seekBackward}
            seekForward={center ? undefined : seekForward}
          />
        </div>
    </CoreControlsContent>
  );
}
