import { Video } from "@videojs/react/video";

import {
  TactilePlayer,
  TactileSkin,
} from "@/registry/bases/ui-sdk/skins/tactile";
import type { TactileGlaze } from "@/registry/bases/ui-sdk/skins/tactile";

import { previewMedia } from "../shared";

export default function TactileSkinPreview({
  state,
}: {
  state?: TactileGlaze;
}) {
  return (
    <TactilePlayer>
      <TactileSkin glaze={state}>
        <Video {...previewMedia} playsInline preload="metadata" />
      </TactileSkin>
    </TactilePlayer>
  );
}
