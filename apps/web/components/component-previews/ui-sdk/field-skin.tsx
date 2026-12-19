import { Video } from "@videojs/react/video";

import { FieldPlayer, FieldSkin } from "@/registry/bases/ui-sdk/skins/field";
import type { FieldTheme } from "@/registry/bases/ui-sdk/skins/field";

import { previewMedia } from "../shared";

export default function FieldSkinPreview({ state }: { state?: FieldTheme }) {
  return (
    <FieldPlayer>
      <FieldSkin theme={state} title="Video.js demo film">
        <Video {...previewMedia} playsInline preload="metadata">
          <track default kind="chapters" src="/preview/chapters.vtt" />
        </Video>
      </FieldSkin>
    </FieldPlayer>
  );
}
