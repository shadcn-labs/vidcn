import {
  Container,
  selectFullscreen,
  selectPlayback,
  usePlayer,
} from "@videojs/react";
import { Video } from "@videojs/react/video";
import { MaximizeIcon, MinimizeIcon, PauseIcon, PlayIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { previewMedia } from "../shared";

const buttonClassName =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60";

/** Runs a player request whose rejection (blocked autoplay, denied fullscreen) needs no handling in a demo. */
const attempt = async (request: () => Promise<unknown> | undefined) => {
  try {
    await request();
  } catch {
    // The control stays usable; the reader can try again.
  }
};

export const PreviewPlayButton = () => {
  const playback = usePlayer(selectPlayback);
  const paused = playback?.paused ?? true;
  return (
    <button
      aria-label={paused ? "Play" : "Pause"}
      className={buttonClassName}
      onClick={() =>
        paused ? attempt(() => playback?.play()) : playback?.pause()
      }
      type="button"
    >
      {paused ? (
        <PlayIcon className="size-5 fill-current" />
      ) : (
        <PauseIcon className="size-5 fill-current" />
      )}
    </button>
  );
};

export const PreviewFullscreenButton = () => {
  const fullscreen = usePlayer(selectFullscreen);
  if (!fullscreen || fullscreen.fullscreenAvailability === "unsupported") {
    return null;
  }
  const active = fullscreen.isFullscreen;
  return (
    <button
      aria-label={active ? "Exit fullscreen" : "Enter fullscreen"}
      className={buttonClassName}
      onClick={() =>
        attempt(() =>
          active ? fullscreen.exitFullscreen() : fullscreen.requestFullscreen()
        )
      }
      type="button"
    >
      {active ? (
        <MinimizeIcon className="size-4" />
      ) : (
        <MaximizeIcon className="size-4" />
      )}
    </button>
  );
};

/** The player surface of a preview: video, plus the given controls overlaid along the bottom. */
export const PreviewStage = ({
  children,
  className,
  media = previewMedia,
  tracks,
}: {
  children: ReactNode;
  className?: string;
  media?: { poster?: string; src: string };
  tracks?: ReactNode;
}) => (
  <Container
    className={cn(
      "group/stage relative aspect-video w-full overflow-hidden rounded-xl bg-black",
      className
    )}
  >
    <Video
      {...media}
      className="size-full object-contain"
      playsInline
      preload="metadata"
    >
      {tracks}
    </Video>
    <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-linear-to-t from-black/80 to-transparent px-3 pt-10 pb-2">
      {children}
    </div>
  </Container>
);
