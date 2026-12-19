"use client";

import { streamTypeFeature } from "@videojs/core/dom";
import { createPlayer } from "@videojs/react";
import { videoFeatures } from "@videojs/react/video";

/** One FIELD player: the Video.js store every UI SDK control reads and drives. */
export const {
  Player: FieldPlayer,
  usePlayer: useField,
  useMedia: useFieldMedia,
} = createPlayer({ features: [...videoFeatures, streamTypeFeature] });
