// Adapted for VideoCN from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import { SeekIndicator as SeekIndicatorPrimitive } from '@videojs/react';
import { ChevronIcon as ChevronIconPrimitive } from '../icons';

import { cn } from '../../resolve-class-name';

/** Feedback for the arrow-key and double-tap seeks, shown on the side it seeks towards. */
export function SeekIndicator() {
  return (
    <SeekIndicatorPrimitive.Root className={cn('media-indicator', 'media-seek-indicator')}>
      <ChevronIconPrimitive className={'media-seek-indicator-icon'} />
      <SeekIndicatorPrimitive.Value className={'media-seek-indicator-value'} />
    </SeekIndicatorPrimitive.Root>
  );
}
