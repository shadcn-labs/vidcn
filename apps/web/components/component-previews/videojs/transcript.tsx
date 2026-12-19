import { VideoPlayer } from "@videojs/react/video";

import { SeekBar } from "@/registry/bases/videojs/ui/seek-bar";
import { Transcript } from "@/registry/bases/videojs/ui/transcript";

import { PreviewPlayButton, PreviewStage } from "./preview-player";

export default function TranscriptPreview() {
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
        >
          <track
            kind="captions"
            label="English"
            src="/preview/transcript.vtt"
            srcLang="en"
          />
        </PreviewStage>
        <div className="relative h-72 md:h-auto">
          <Transcript className="absolute inset-0" />
        </div>
      </div>
    </VideoPlayer>
  );
}
