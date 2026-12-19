import { Video } from "@videojs/react/video";
import { useRef } from "react";

import type { OffsetCompareMode } from "@/registry/bases/videojs/skins/offset";
import {
  OffsetPlayer,
  OffsetSkin,
} from "@/registry/bases/videojs/skins/offset";

import { previewMedia } from "./shared";

export default function OffsetPreview({
  state,
}: {
  state?: OffsetCompareMode;
}) {
  const mediaRef = useRef<HTMLVideoElement>(null);

  return (
    <OffsetPlayer>
      <OffsetSkin
        initialMode={state}
        initialReference={state ? 12 : undefined}
        mediaRef={mediaRef}
        source={previewMedia.src}
      >
        <Video
          {...previewMedia}
          playsInline
          preload="metadata"
          ref={mediaRef}
        />
      </OffsetSkin>
    </OffsetPlayer>
  );
}
