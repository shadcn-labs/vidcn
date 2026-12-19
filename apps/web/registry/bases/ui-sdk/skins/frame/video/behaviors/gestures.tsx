import { CoreGesture } from '../../../lib/core-behaviors';

export interface VideoGesturesProps {
  disabled?: boolean | undefined;
}

export function VideoGestures({ disabled = false }: VideoGesturesProps = {}) {
  return (
    <>
      <CoreGesture disabled={disabled} type="tap" action="togglePaused" pointer="mouse" region="center" />
      <CoreGesture disabled={disabled} type="tap" action="toggleControls" pointer="touch" />
      <CoreGesture disabled={disabled} type="doubletap" action="seekStep" region="left" />
      <CoreGesture disabled={disabled} type="doubletap" action="toggleFullscreen" region="center" />
      <CoreGesture disabled={disabled} type="doubletap" action="seekStep" region="right" />
    </>
  );
}
