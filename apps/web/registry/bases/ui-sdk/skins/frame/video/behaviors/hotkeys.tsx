import { CoreHotkey } from '../../../lib/core-behaviors';

import { PlaybackHotkeys } from './playback-hotkeys';

export interface VideoHotkeysProps {
  disabled?: boolean | undefined;
}

export function VideoHotkeys({ disabled = false }: VideoHotkeysProps = {}) {
  return (
    <>
      <PlaybackHotkeys disabled={disabled} />
      <CoreHotkey disabled={disabled} keys="f" action="toggleFullscreen" />
      <CoreHotkey disabled={disabled} keys="c" action="toggleSubtitles" />
      <CoreHotkey disabled={disabled} keys="i" action="togglePictureInPicture" />
    </>
  );
}
