import { Video } from "@videojs/react/video";

import { PlatePlayer, PlateSkin } from "@/registry/bases/ui-sdk/skins/plate";
import type { PlateTheme } from "@/registry/bases/ui-sdk/skins/plate";

import { previewMedia } from "../shared";

export default function PlateSkinPreview({ state }: { state?: PlateTheme }) {
  return (
    <PlatePlayer>
      <PlateSkin theme={state}>
        <Video {...previewMedia} playsInline preload="metadata">
          <track default kind="chapters" src="/preview/chapters.vtt" />
        </Video>
      </PlateSkin>
    </PlatePlayer>
  );
}
