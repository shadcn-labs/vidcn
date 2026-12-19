import { Video } from "@videojs/react/video";

import type { SightlineSkinProps } from "@/registry/bases/videojs/skins/sightline";
import {
  SightlinePlayer,
  SightlineSkin,
} from "@/registry/bases/videojs/skins/sightline";

import { previewMedia } from "./shared";

export default function SightlinePreview({
  state,
}: {
  state?: SightlineSkinProps["initialMode"];
}) {
  return (
    <SightlinePlayer>
      <SightlineSkin
        initialMode={state}
        sourceKey={previewMedia.src}
        title="Video.js demo film"
      >
        <Video {...previewMedia} playsInline preload="metadata">
          <track default kind="chapters" src="/preview/chapters.vtt" />
        </Video>
      </SightlineSkin>
    </SightlinePlayer>
  );
}
