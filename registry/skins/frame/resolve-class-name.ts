// Adapted for VideoCN from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.

import type { ClassValue } from 'clsx';

export { clsx as cn } from 'clsx';

type ClassName<State> = ClassValue | ((state: State) => ClassValue);

export function resolveClassName<State>(className: ClassName<State>, state: State): ClassValue {
  return typeof className === 'function' ? className(state) : className;
}
