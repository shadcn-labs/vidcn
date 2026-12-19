import { useCallback } from "react";

import { mountTactilePaperKeyPlayer } from "@/registry/bases/videojs/skins/tactile-paper-key/tactile-paper-key-player";

import { HtmlComponentPreview } from "./shared";

type PlayerOptions = Parameters<typeof mountTactilePaperKeyPlayer>[1];

export default function TactilePaperKeyPreview({
  state,
}: {
  state?: PlayerOptions["glaze"];
}) {
  const mount = useCallback<typeof mountTactilePaperKeyPlayer>(
    (host, options) =>
      mountTactilePaperKeyPlayer(host, { ...options, glaze: state }),
    [state]
  );

  return <HtmlComponentPreview mount={mount} />;
}
