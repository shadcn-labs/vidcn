"use client";

import { useTranslator } from "@videojs/react/i18n";

export type Label = (text: string) => string;

/** Translates skin copy under `sightline.*`, falling back to the English text. */
export const useLabel = (): Label => {
  const translate = useTranslator();
  return (text) =>
    translate(
      `sightline.${text.toLowerCase().replaceAll(/[^a-z0-9]+/g, "_")}`,
      {
        default: text,
      }
    );
};
