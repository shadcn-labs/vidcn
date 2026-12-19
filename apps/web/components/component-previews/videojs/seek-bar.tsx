import { VideoPlayer } from "@videojs/react/video";

import { SeekBar } from "@/registry/bases/videojs/ui/seek-bar";

import { PreviewPlayButton, PreviewStage } from "./preview-player";

export default function SeekBarPreview() {
  return (
    <VideoPlayer>
      <PreviewStage
        controls={
          <>
            <PreviewPlayButton />
            <SeekBar />
          </>
        }
      />
    </VideoPlayer>
  );
}
