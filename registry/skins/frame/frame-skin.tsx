'use client';

// Adapted for VideoCN from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import './styles/video/frame.css';
import './video/skin.css';
import { Container as ContainerPrimitive, Poster as PosterPrimitive, Slider as SliderPrimitive } from '@videojs/react';
import type { ReactNode } from 'react';

import { cn } from './resolve-class-name';

import { VideoGestures } from './video/behaviors/gestures';
import { VideoHotkeys } from './video/behaviors/hotkeys';
import { VideoControls } from './video/controls';
import { ErrorDialog } from './video/shared/error-dialog';
import { Indicators } from './video/shared/indicators';
import { SeekIndicator } from './video/shared/seek-indicator';
import { StatusAnnouncer } from './video/shared/status-announcer';
import { TitleCard } from './video/shared/title-card';
import { Poster } from './video/shared/video-feedback';

export interface FrameSkinProps extends Omit<ContainerPrimitive.Props, 'children'> {
  children?: ReactNode;
  renderPoster?: PosterPrimitive.ImageProps['render'];
  renderThumbnail?: SliderPrimitive.Thumbnail.ImageProps['render'];
}

export function FrameSkin({ children, className, renderPoster, renderThumbnail, ...props }: FrameSkinProps = {}) {
  return (
    <ContainerPrimitive
      className={cn('videocn-frame-skin', 'media-container', 'media-video', className)}
      data-theme="frame"
      data-preset="video"
      {...props}
    >
      {children}
      <Poster renderImage={renderPoster} />
      <TitleCard />
      <ErrorDialog />
      <VideoControls renderThumbnail={renderThumbnail} />

      <VideoHotkeys />
      <VideoGestures />
      <StatusAnnouncer />
      <Indicators>
        <SeekIndicator />
      </Indicators>
    </ContainerPrimitive>
  );
}
