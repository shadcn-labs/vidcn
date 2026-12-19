import { useCallback } from "react";

import { mountRedThreadPlayer } from "@/registry/bases/videojs/skins/red-thread/red-thread-player";

import { HtmlComponentPreview } from "./shared";

type PlayerOptions = Parameters<typeof mountRedThreadPlayer>[1];

const tracks: PlayerOptions["tracks"] = [
  { default: true, kind: "chapters", src: "/preview/chapters.vtt" },
  {
    kind: "captions",
    label: "English",
    src: "/preview/captions.vtt",
    srclang: "en",
  },
];

export default function RedThreadPreview({
  state,
}: {
  state?: PlayerOptions["accent"];
}) {
  const mount = useCallback<typeof mountRedThreadPlayer>(
    (host, options) =>
      mountRedThreadPlayer(host, { ...options, accent: state, tracks }),
    [state]
  );

  return <HtmlComponentPreview mount={mount} />;
}
