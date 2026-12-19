// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import { CoreSeekIndicator } from '../../../lib/core-behaviors';
import { ChevronIcon as ChevronIconPrimitive } from '../icons';

import { cn } from '../../resolve-class-name';

/** Feedback for the arrow-key and double-tap seeks, shown on the side it seeks towards. */
export function SeekIndicator() {
  return (
    <CoreSeekIndicator
      className={cn('media-indicator', 'media-seek-indicator')}
      valueClassName={'media-seek-indicator-value'}
    >
      <ChevronIconPrimitive className={'media-seek-indicator-icon'} />
    </CoreSeekIndicator>
  );
}
