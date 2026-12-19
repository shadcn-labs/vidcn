import { VideoPlayer } from "@videojs/react/video";

import { PlaybackSpeedMenu } from "@/registry/bases/videojs/ui/playback-speed-menu";
import { SeekBar } from "@/registry/bases/videojs/ui/seek-bar";

import { PreviewPlayButton, PreviewStage } from "./preview-player";

export default function PlaybackSpeedMenuPreview() {
  return (
    <VideoPlayer>
      <PreviewStage
        controls={
          <>
            <PreviewPlayButton />
            <SeekBar />
            <PlaybackSpeedMenu />
          </>
        }
      />
    </VideoPlayer>
  );
}
