import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  extends: [core, react, next, vitest],
  ignorePatterns: [
    "apps/web/public/r/**",
    "apps/web/registry/bases/videojs/skins/**",
    "apps/web/registry/bases/ui-sdk/skins/**",
    ".agents/**",
    ".cursor/**",
    ".changeset/**",
    ".claude/**",
    "apps/web/.web-kits/**",
    "apps/web/audio/**",
  ],
});
