import { streamTypeFeature } from "@videojs/core/dom";
import { createPlayer } from "@videojs/react";
import { videoFeatures } from "@videojs/react/video";

/** The player store for the Tactile skin: every video feature (playback, rate, quality, volume, text tracks…). */
export const {
  Player: TactilePlayer,
  usePlayer: useTactilePlayer,
  useMedia: useTactileMedia,
} = createPlayer({ features: [...videoFeatures, streamTypeFeature] });
