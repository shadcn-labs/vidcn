'use client';

// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: the keys, timeline, volume popover, tooltips and settings menu are UI SDK behaviors.

import './styles/video/frame.css';
import './video/skin.css';
import { Container as ContainerPrimitive } from '@videojs/react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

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
  renderPoster?: (props: ComponentPropsWithoutRef<'img'>) => ReactNode;
}

export function FrameSkin({ children, className, renderPoster, ...props }: FrameSkinProps = {}) {
  return (
    <ContainerPrimitive
      className={cn('vidcn-frame-skin', 'media-container', 'media-video', className)}
      data-theme="frame"
      data-preset="video"
      {...props}
    >
      {children}
      <Poster renderImage={renderPoster} />
      <TitleCard />
      <ErrorDialog />
      <VideoControls />

      <VideoHotkeys />
      <VideoGestures />
      <StatusAnnouncer />
      <Indicators>
        <SeekIndicator />
      </Indicators>
    </ContainerPrimitive>
  );
}
