import { CoreControlsRoot } from '../../lib/core-behaviors';

import { SettingsMenu } from './shared/settings-menu';
import { VideoControlsContent } from './shared/video-controls';

/** One control bar along the bottom; no centre overlay. Tapping the picture still toggles playback (see gestures). */
export function VideoControls() {
  return (
    <CoreControlsRoot>
      <VideoControlsContent menu={<SettingsMenu />} />
    </CoreControlsRoot>
  );
}
