import { Video, VideoPlayer } from "@videojs/react/video";

import { FrameSkin } from "@/registry/bases/videojs/skins/frame/frame-skin";

import { previewMedia } from "./shared";

export default function FramePreview({
  state,
}: {
  state?: "none" | "chapters" | "captions";
}) {
  return (
    <VideoPlayer>
      <FrameSkin>
        <Video {...previewMedia} playsInline preload="metadata">
          {state === "chapters" && (
            <track default kind="chapters" src="/preview/chapters.vtt" />
          )}
          {state === "captions" && (
            <track
              default
              kind="captions"
              label="English"
              src="/preview/captions.vtt"
              srcLang="en"
            />
          )}
        </Video>
      </FrameSkin>
    </VideoPlayer>
  );
}
