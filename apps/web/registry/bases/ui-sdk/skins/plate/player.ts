"use client";

import { streamTypeFeature } from "@videojs/core/dom";
import { createPlayer } from "@videojs/react";
import { videoFeatures } from "@videojs/react/video";

/** The Plate player: Video.js's video features, with the controls drawn by `PlateSkin`. */
export const { Player: PlatePlayer, usePlayer: usePlate } = createPlayer({
  features: [...videoFeatures, streamTypeFeature],
});
