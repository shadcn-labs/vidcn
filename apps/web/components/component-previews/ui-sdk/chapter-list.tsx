import { VideoPlayer } from "@videojs/react/video";

import { ChapterList } from "@/registry/bases/ui-sdk/ui/chapter-list";
import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";

import { PreviewPlayButton, PreviewStage } from "./preview-stage";

export default function ChapterListPreview() {
  return (
    <VideoPlayer>
      <div className="@container">
        <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_15rem]">
          <PreviewStage
            tracks={
              <track default kind="chapters" src="/preview/chapters.vtt" />
            }
          >
            <PreviewPlayButton />
            <SeekBar className="flex-1" />
          </PreviewStage>
          <ChapterList className="max-h-72 @2xl:h-0 @2xl:max-h-none @2xl:min-h-full" />
        </div>
      </div>
    </VideoPlayer>
  );
}
