import { VideoPlayer } from "@videojs/react/video";

import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";
import { VolumeControl } from "@/registry/bases/ui-sdk/ui/volume-control";

import { PreviewPlayButton, PreviewStage } from "./preview-stage";

export default function VolumeControlPreview() {
  return (
    <VideoPlayer>
      <PreviewStage>
        <PreviewPlayButton />
        <VolumeControl />
        <SeekBar className="flex-1" />
      </PreviewStage>
    </VideoPlayer>
  );
}
