// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import {
  CoreBufferingIndicator,
  CoreControlsGroup,
  CorePoster,
} from '../../../lib/core-behaviors';
import { SpinnerIcon as SpinnerIconPrimitive } from '../icons';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '../../resolve-class-name';

export function Poster({
  renderImage,
}: { renderImage?: (props: ComponentPropsWithoutRef<'img'>) => ReactNode } = {}) {
  return (
    <CorePoster
      className={'media-poster'}
      imageClassName={'media-poster-image'}
      renderImage={renderImage}
    />
  );
}

export function BufferingIndicator({ className }: { className?: string } = {}) {
  return (
    <CoreBufferingIndicator className={cn('media-buffering-indicator', className)}>
      <SpinnerIconPrimitive className={'media-buffering-indicator-spinner-icon'} />
    </CoreBufferingIndicator>
  );
}

export function VideoBufferingIndicator() {
  return (
    <CoreControlsGroup className={'media-buffering-indicator-controls'}>
      <BufferingIndicator className={'media-buffering-indicator-backdrop'} />
    </CoreControlsGroup>
  );
}
