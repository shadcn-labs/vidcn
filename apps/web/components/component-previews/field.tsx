import { useCallback } from "react";

import { mountFieldPlayer } from "@/registry/bases/videojs/skins/field/field-player";
import type { Theme } from "@/registry/bases/videojs/skins/field/theme";

import { HtmlComponentPreview } from "./shared";

export default function FieldPreview({ state }: { state?: Theme }) {
  const mount = useCallback<typeof mountFieldPlayer>(
    (host, options) => mountFieldPlayer(host, { ...options, theme: state }),
    [state]
  );

  return <HtmlComponentPreview mount={mount} />;
}
