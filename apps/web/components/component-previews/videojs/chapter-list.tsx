import { VideoPlayer } from "@videojs/react/video";

import { ChapterList } from "@/registry/bases/videojs/ui/chapter-list";
import { SeekBar } from "@/registry/bases/videojs/ui/seek-bar";

import { PreviewPlayButton, PreviewStage } from "./preview-player";

export default function ChapterListPreview() {
  return (
    <VideoPlayer>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <PreviewStage
          className="self-start border border-border"
          controls={
            <>
              <PreviewPlayButton />
              <SeekBar />
            </>
          }
        >
          <track default kind="chapters" src="/preview/chapters.vtt" />
        </PreviewStage>
        <div className="relative h-64 md:h-auto">
          <ChapterList className="absolute inset-0" />
        </div>
      </div>
    </VideoPlayer>
  );
}
