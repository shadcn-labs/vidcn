import { Video } from "@videojs/react/video";

import { SlatePlayer, SlateSkin } from "@/registry/bases/ui-sdk/skins/slate";

import { previewMedia } from "../shared";

export default function SlateSkinPreview({
  state,
}: {
  state?: "accent" | "no-chapters";
}) {
  return (
    <SlatePlayer>
      <SlateSkin accent={state === "accent" ? "#9be15d" : undefined}>
        <Video {...previewMedia} playsInline preload="metadata">
          {state === "no-chapters" ? null : (
            <track default kind="chapters" src="/preview/chapters.vtt" />
          )}
        </Video>
      </SlateSkin>
    </SlatePlayer>
  );
}
