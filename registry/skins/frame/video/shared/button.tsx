// Adapted for VideoCN from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import type { ComponentProps } from 'react';

import { cn } from '../../resolve-class-name';

export type ButtonProps = ComponentProps<'button'>;

export function Button({ className, ...props }: ButtonProps) {
  return <button className={cn('media-button', className)} {...props} />;
}
