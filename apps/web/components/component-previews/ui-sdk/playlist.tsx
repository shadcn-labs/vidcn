import { VideoPlayer } from "@videojs/react/video";
import { useState } from "react";

import { Playlist } from "@/registry/bases/ui-sdk/ui/playlist";
import type { PlaylistItem } from "@/registry/bases/ui-sdk/ui/playlist";
import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";

import { previewMedia } from "../shared";
import { PreviewPlayButton, PreviewStage } from "./preview-stage";

const mux = (playbackId: string) => ({
  poster: `https://image.mux.com/${playbackId}/thumbnail.jpg?width=480&time=6`,
  src: `https://stream.mux.com/${playbackId}/high.mp4`,
});

const items: PlaylistItem[] = [
  {
    ...previewMedia,
    description: "The demo film used across vidcn previews.",
    duration: 36,
    id: "demo-film",
    title: "Video.js demo film",
  },
  {
    ...mux("a4nOgmxGWg6gULfcBbAa00gXyfcwPnAFldF8RdsNyk8M"),
    description: "Blue ink blooming in water.",
    duration: 24,
    id: "ink",
    title: "Ink in water",
  },
  {
    ...mux("VZtzUzGRv02OhRnZCxcNg49OilvolTqdnFLEqBsTwaxU"),
    description: "An animated short over a sunlit forest.",
    duration: 630,
    id: "canopy",
    title: "Above the canopy",
  },
];

export default function PlaylistPreview() {
  const [value, setValue] = useState(items[0].id);
  const active = items.find((item) => item.id === value) ?? items[0];

  return (
    <VideoPlayer>
      <div className="@container">
        <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
          <PreviewStage
            className="border border-border"
            media={{ poster: active.poster, src: active.src }}
          >
            <PreviewPlayButton />
            <SeekBar className="flex-1" />
          </PreviewStage>
          <Playlist
            className="h-80 @2xl:h-0 @2xl:min-h-full"
            items={items}
            onValueChange={setValue}
            value={value}
          />
        </div>
      </div>
    </VideoPlayer>
  );
}
