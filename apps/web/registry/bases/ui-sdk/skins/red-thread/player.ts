"use client";

import { createPlayer } from "@videojs/react";
import { videoFeatures } from "@videojs/react/video";

/** The Red Thread player: the video feature set, read by the skin and its canvas. */
export const { Player: RedThreadPlayer, usePlayer: useRedThreadPlayer } =
  createPlayer({ features: videoFeatures });
