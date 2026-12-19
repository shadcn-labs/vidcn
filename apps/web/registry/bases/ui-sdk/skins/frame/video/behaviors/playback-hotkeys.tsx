import { CoreHotkey } from '../../../lib/core-behaviors';

export interface PlaybackHotkeysProps {
  disabled?: boolean | undefined;
}

export function PlaybackHotkeys({ disabled = false }: PlaybackHotkeysProps = {}) {
  return (
    <>
      <CoreHotkey disabled={disabled} keys="Space" action="togglePaused" />
      <CoreHotkey disabled={disabled} keys="k" action="togglePaused" />
      <CoreHotkey disabled={disabled} keys="m" action="toggleMuted" />
      <CoreHotkey disabled={disabled} keys="ArrowRight" action="seekStep" />
      <CoreHotkey disabled={disabled} keys="ArrowLeft" action="seekStep" />
      <CoreHotkey disabled={disabled} keys="l" action="seekStep" />
      <CoreHotkey disabled={disabled} keys="j" action="seekStep" />
      <CoreHotkey disabled={disabled} keys="ArrowUp" action="volumeStep" />
      <CoreHotkey disabled={disabled} keys="ArrowDown" action="volumeStep" />
      <CoreHotkey disabled={disabled} keys="0-9" action="seekToPercent" />
      <CoreHotkey disabled={disabled} keys="Home" action="seekToPercent" value={0} />
      <CoreHotkey disabled={disabled} keys="End" action="seekToPercent" value={100} />
      <CoreHotkey disabled={disabled} keys=">" action="speedUp" />
      <CoreHotkey disabled={disabled} keys="<" action="speedDown" />
    </>
  );
}
