import { useCallback } from "react";

import type { PlateTheme } from "@/registry/bases/videojs/skins/plate/plate-player";
import { mountPlatePlayer } from "@/registry/bases/videojs/skins/plate/plate-player";

import { HtmlComponentPreview } from "./shared";

export default function PlatePreview({ state }: { state?: PlateTheme }) {
  const mount = useCallback<
    (host: HTMLElement, media: { src: string; poster: string }) => () => void
  >(
    (host, media) =>
      mountPlatePlayer(host, {
        ...media,
        chapters: "/preview/chapters.vtt",
        theme: state,
        title: "Preview film",
      }),
    [state]
  );

  return <HtmlComponentPreview mount={mount} />;
}
