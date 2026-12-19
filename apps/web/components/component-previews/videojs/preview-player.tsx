"use client";

import {
  Container,
  PlayButton,
  selectPlayback,
  usePlayer,
} from "@videojs/react";
import { Video } from "@videojs/react/video";
import { Pause, Play } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { previewMedia } from "../shared";

export const PreviewPlayButton = () => {
  const paused = usePlayer((state) => selectPlayback(state)?.paused ?? true);

  return (
    <PlayButton className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-white outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70">
      {paused ? (
        <Play aria-hidden className="size-5 fill-current" />
      ) : (
        <Pause aria-hidden className="size-5 fill-current" />
      )}
    </PlayButton>
  );
};

/** A player surface with controls overlaid along its bottom edge. */
export const PreviewStage = ({
  children,
  className,
  controls,
  videoProps,
}: {
  children?: ReactNode;
  className?: string;
  controls: ReactNode;
  videoProps?: ComponentProps<typeof Video>;
}) => (
  <Container
    className={cn(
      "relative isolate overflow-hidden rounded-xl bg-black text-white",
      className
    )}
  >
    <Video
      {...previewMedia}
      className="block aspect-video w-full"
      playsInline
      preload="metadata"
      {...videoProps}
    >
      {children}
    </Video>
    <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-linear-to-t from-black/80 to-transparent px-2 pt-12 pb-1.5 sm:gap-2 sm:px-3">
      {controls}
    </div>
  </Container>
);
