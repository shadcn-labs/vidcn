import { mountFieldPlayer } from "@/registry/skins/field/field-player";

import { HtmlSkinPreview } from "./shared";

export default function FieldPreview() {
  return <HtmlSkinPreview mount={mountFieldPlayer} />;
}
