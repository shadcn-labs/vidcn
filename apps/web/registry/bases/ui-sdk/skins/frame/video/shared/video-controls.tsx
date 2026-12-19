import { CoreControlsBackdrop } from '../../../lib/core-behaviors';
import type { ReactNode } from 'react';

import { CaptionsToggle } from './captions-button';
import { ControlsContent, type ControlsSlots } from './controls';
import { ScreenControls } from './screen-controls';
import { Title } from './title';
import { VideoBufferingIndicator } from './video-feedback';

export function VideoControlsContent({
  center = false,
  live = false,
  menu,
  seekBackward,
  seekForward,
}: ControlsSlots & { center?: boolean; live?: boolean; menu?: ReactNode } = {}) {
  return (
    <>
      <CoreControlsBackdrop className={'video-controls-backdrop'} />
      <VideoBufferingIndicator />
      <ControlsContent
        captions={!live && <CaptionsToggle />}
        center={center}
        live={live}
        menu={
          <>
            {menu}
            <ScreenControls />
          </>
        }
        seekBackward={seekBackward}
        seekForward={seekForward}
        top={<Title />}
      />
    </>
  );
}
