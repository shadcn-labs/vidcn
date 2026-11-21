import { Video, VideoPlayer } from "@videojs/react/video";

import { FrameSkin } from "@/registry/skins/frame/frame-skin";

import { previewMedia } from "./shared";

export default function FramePreview() {
  return (
    <VideoPlayer>
      <FrameSkin>
        <Video {...previewMedia} playsInline preload="metadata" />
      </FrameSkin>
    </VideoPlayer>
  );
}
