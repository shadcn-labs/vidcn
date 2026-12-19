import { VideoPlayer } from "@videojs/react/video";

import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";

import { PreviewPlayButton, PreviewStage } from "./preview-stage";

export default function SeekBarPreview() {
  return (
    <VideoPlayer>
      <PreviewStage>
        <PreviewPlayButton />
        <SeekBar className="flex-1" />
      </PreviewStage>
    </VideoPlayer>
  );
}
