import { useCallback } from "react";

import { mountSlatePlayer } from "@/registry/bases/videojs/skins/slate/slate-player";

import { HtmlComponentPreview } from "./shared";

const chapters = {
  default: true,
  kind: "chapters",
  src: "/preview/chapters.vtt",
} as const;

export default function SlatePreview({
  state,
}: {
  state?: "accent" | "no-chapters";
}) {
  const mount = useCallback(
    (host: HTMLElement, media: { src: string; poster?: string }) =>
      mountSlatePlayer(host, {
        ...media,
        accent: state === "accent" ? "#9be15d" : undefined,
        title: "Video.js demo film",
        tracks: state === "no-chapters" ? [] : [chapters],
      }),
    [state]
  );

  return <HtmlComponentPreview mount={mount} />;
}
