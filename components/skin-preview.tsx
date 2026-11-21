"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const PlayerLoading = () => (
  <output className="grid aspect-video place-items-center bg-neutral-950 text-sm text-neutral-300">
    Loading player…
  </output>
);

// HTML skins register custom elements on import; resolve all preview modules only on the client.
const players: Partial<Record<string, ComponentType>> = {
  field: dynamic(() => import("./skin-previews/field"), {
    loading: PlayerLoading,
    ssr: false,
  }),
  frame: dynamic(() => import("./skin-previews/frame"), {
    loading: PlayerLoading,
    ssr: false,
  }),
  sightline: dynamic(() => import("./skin-previews/sightline"), {
    loading: PlayerLoading,
    ssr: false,
  }),
  "tactile-paper-key": dynamic(
    () => import("./skin-previews/tactile-paper-key"),
    {
      loading: PlayerLoading,
      ssr: false,
    }
  ),
};

export const SkinPreview = ({ skin }: { skin: string }) => {
  const Player = players[skin];
  if (!Player) {
    throw new Error(`No preview registered for skin: ${skin}`);
  }

  return (
    <div className="overflow-hidden rounded-xl bg-neutral-950 text-white">
      <Player />
    </div>
  );
};
