"use client";

import { streamTypeFeature } from "@videojs/core/dom";
import { createPlayer } from "@videojs/react";
import { videoFeatures } from "@videojs/react/video";

/** The Slate player: Video.js's video features, with the controls drawn by `SlateSkin`. */
export const { Player: SlatePlayer, usePlayer: useSlate } = createPlayer({
  features: [...videoFeatures, streamTypeFeature],
});
