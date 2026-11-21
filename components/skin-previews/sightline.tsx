import { Video } from "@videojs/react/video";

import { SightlinePlayer, SightlineSkin } from "@/registry/skins/sightline";

import { previewMedia } from "./shared";

export default function SightlinePreview() {
  return (
    <SightlinePlayer>
      <SightlineSkin sourceKey={previewMedia.src} title="Video.js demo film">
        <Video {...previewMedia} playsInline preload="metadata">
          <track default kind="chapters" src="/preview/chapters.vtt" />
        </Video>
      </SightlineSkin>
    </SightlinePlayer>
  );
}
