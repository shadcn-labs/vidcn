// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: keys are UI SDK buttons and toggles.

import { Button as ButtonPrimitive } from '@ui-sdk/react/button';
import { Toggle as TogglePrimitive } from '@ui-sdk/react/toggle';
import type { ComponentProps } from 'react';

import { cn } from '../../resolve-class-name';

export type ButtonProps = Omit<ComponentProps<typeof ButtonPrimitive>, 'className'> & { className?: string };

export function Button({ className, ...props }: ButtonProps) {
  return <ButtonPrimitive className={cn('media-button', className)} {...props} />;
}

export type ToggleProps = Omit<ComponentProps<typeof TogglePrimitive>, 'className'> & { className?: string };

export function Toggle({ className, ...props }: ToggleProps) {
  return <TogglePrimitive className={cn('media-button', className)} {...props} />;
}

/** A boolean as a data attribute: present when true, the way the Video.js controls mark state. */
export const flag = (on: boolean) => (on ? '' : undefined);

/** Runs a player request whose rejection (blocked autoplay, a refused fullscreen) needs no handling. */
export async function attempt(request: () => Promise<unknown> | undefined) {
  try {
    await request();
  } catch {
    // The control stays usable; the viewer can press it again.
  }
}
