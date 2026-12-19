import { Video } from "@videojs/react/video";

import type { RedThreadSkinProps } from "@/registry/bases/ui-sdk/skins/red-thread";
import {
  RedThreadPlayer,
  RedThreadSkin,
} from "@/registry/bases/ui-sdk/skins/red-thread";

import { previewMedia } from "../shared";

export default function RedThreadSkinPreview({
  state,
}: {
  state?: RedThreadSkinProps["accent"];
}) {
  return (
    <RedThreadPlayer>
      <RedThreadSkin accent={state}>
        <Video {...previewMedia} playsInline preload="metadata">
          <track default kind="chapters" src="/preview/chapters.vtt" />
          <track
            kind="captions"
            label="English"
            src="/preview/captions.vtt"
            srcLang="en"
          />
        </Video>
      </RedThreadSkin>
    </RedThreadPlayer>
  );
}
