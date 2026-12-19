import { VideoPlayer } from "@videojs/react/video";

import { PlaybackSpeedMenu } from "@/registry/bases/ui-sdk/ui/playback-speed-menu";
import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";

import {
  PreviewFullscreenButton,
  PreviewPlayButton,
  PreviewStage,
} from "./preview-stage";

export default function PlaybackSpeedMenuPreview() {
  return (
    <VideoPlayer>
      <PreviewStage>
        <PreviewPlayButton />
        <SeekBar className="flex-1" />
        <PlaybackSpeedMenu />
        <PreviewFullscreenButton />
      </PreviewStage>
    </VideoPlayer>
  );
}
