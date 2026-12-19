import { VideoPlayer } from "@videojs/react/video";

import { SeekBar } from "@/registry/bases/ui-sdk/ui/seek-bar";
import { Transcript } from "@/registry/bases/ui-sdk/ui/transcript";

import { PreviewPlayButton, PreviewStage } from "./preview-stage";

export default function TranscriptPreview() {
  return (
    <VideoPlayer>
      <div className="@container">
        <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
          <PreviewStage
            className="border border-border"
            tracks={
              <track
                kind="captions"
                label="English"
                src="/preview/transcript.vtt"
                srcLang="en"
              />
            }
          >
            <PreviewPlayButton />
            <SeekBar className="flex-1" />
          </PreviewStage>
          <Transcript className="h-72 @2xl:h-0 @2xl:min-h-full" />
        </div>
      </div>
    </VideoPlayer>
  );
}
