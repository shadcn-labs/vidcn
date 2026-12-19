import { VideoPlayer } from "@videojs/react/video";

import { VolumeControl } from "@/registry/bases/videojs/ui/volume-control";

import { PreviewPlayButton, PreviewStage } from "./preview-player";

export default function VolumeControlPreview() {
  return (
    <VideoPlayer>
      <PreviewStage
        controls={
          <>
            <PreviewPlayButton />
            <VolumeControl />
          </>
        }
      />
    </VideoPlayer>
  );
}
