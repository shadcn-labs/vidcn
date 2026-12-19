"use client";

import { VideoPlayer } from "@videojs/react/video";
import { useState } from "react";

import { Playlist } from "@/registry/bases/videojs/ui/playlist";
import type { PlaylistItem } from "@/registry/bases/videojs/ui/playlist";
import { SeekBar } from "@/registry/bases/videojs/ui/seek-bar";

import { previewMedia } from "../shared";
import { PreviewPlayButton, PreviewStage } from "./preview-player";

const lightLeaks = "601n4w1fq88NJiVpzvrQQeQfNnnjjfKMIN7dCGAEarTs";
const bigBuckBunny = "VcmKA6aqzIzlg3MayLJDnbF55kX00mds028Z65QxvBYaA";

const items: PlaylistItem[] = [
  {
    description: "Arcades, roller rinks, and fireworks on tape.",
    duration: 35,
    id: "demo-film",
    poster: previewMedia.poster,
    src: previewMedia.src,
    title: "Video.js demo film",
  },
  {
    description: "Soft washes of color drifting through the lens.",
    duration: 16,
    id: "light-leaks",
    poster: `https://image.mux.com/${lightLeaks}/thumbnail.jpg?width=640&time=6`,
    src: `https://stream.mux.com/${lightLeaks}/highest.mp4`,
    title: "Light leaks",
  },
  {
    description: "A clip from the Blender Foundation's open movie.",
    duration: 59,
    id: "big-buck-bunny",
    poster: `https://image.mux.com/${bigBuckBunny}/thumbnail.jpg?width=640&time=10`,
    src: `https://stream.mux.com/${bigBuckBunny}/high.mp4`,
    title: "Big Buck Bunny",
  },
];

export default function PlaylistPreview() {
  const [value, setValue] = useState(items[0].id);
  const item = items.find((entry) => entry.id === value) ?? items[0];

  return (
    <VideoPlayer>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem]">
        <PreviewStage
          className="self-start border border-border"
          controls={
            <>
              <PreviewPlayButton />
              <SeekBar />
            </>
          }
          videoProps={{ poster: item.poster, src: item.src }}
        />
        <div className="relative h-80 md:h-auto">
          <Playlist
            className="absolute inset-0"
            items={items}
            onValueChange={setValue}
            value={value}
          />
        </div>
      </div>
    </VideoPlayer>
  );
}
