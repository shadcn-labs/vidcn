// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a UI SDK tooltip rendered inside the player container.

import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from '@ui-sdk/react/tooltip';
import { useContainer } from '@videojs/react';
import type { ClassValue } from 'clsx';
import { cloneElement } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { cn } from '../../resolve-class-name';

export function ButtonTooltip({
  children,
  delay,
  disabled,
  label,
  popupClassName,
  shortcut,
  trigger,
}: {
  /** The key's content, rendered inside the trigger. */
  children?: ReactNode;
  delay?: number;
  disabled?: boolean;
  label: ReactNode;
  popupClassName?: ClassValue;
  shortcut?: string;
  /** The key: a UI SDK button, toggle or menu trigger. */
  trigger: ReactElement;
}) {
  const container = useContainer();
  if (disabled) {
    return cloneElement(trigger, undefined, children);
  }
  return (
    <Tooltip container={container} delay={delay} shortcut={shortcut}>
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent
        className={cn('media-popup', 'media-popup-safe-area', 'media-tooltip-popup', popupClassName)}
        side="top"
        sideOffset={8}
      >
        <span>{label}</span>
        {shortcut ? <TooltipShortcut className={'media-tooltip-shortcut'} /> : null}
      </TooltipContent>
    </Tooltip>
  );
}
