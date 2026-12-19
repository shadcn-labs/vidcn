import { Controls } from '@videojs/react';

import { SettingsMenu } from './shared/settings-menu';
import { VideoControlsContent } from './shared/video-controls';

/** One control bar along the bottom; no centre overlay. Tapping the picture still toggles playback (see gestures). */
export function VideoControls() {
  return (
    <Controls.Root>
      <VideoControlsContent menu={<SettingsMenu />} />
    </Controls.Root>
  );
}
