"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { DEFAULT_BASE } from "@/registry/bases";
import type { BaseName } from "@/registry/bases";

const PlayerLoading = () => (
  <output className="grid aspect-video place-items-center bg-muted text-sm text-muted-foreground">
    Loading player…
  </output>
);

const PlateLoading = () => (
  <div className="flex flex-col gap-3 rounded-xl bg-muted p-3">
    <output className="grid aspect-video place-items-center text-sm text-muted-foreground">
      Loading player…
    </output>
    <div className="h-36" />
  </div>
);

const createPanelLoading = (gridClassName: string, panelClassName: string) =>
  function PanelLoading() {
    return (
      <div className="@container">
        <div className={gridClassName}>
          <output className="grid aspect-video place-items-center rounded-xl border border-border bg-muted text-sm text-muted-foreground">
            Loading player…
          </output>
          <div
            className={cn(
              "rounded-xl border border-border bg-card",
              panelClassName
            )}
          />
        </div>
      </div>
    );
  };

const VideojsChapterListLoading = createPanelLoading(
  "grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]",
  "h-64 md:h-auto"
);
const UiSdkChapterListLoading = createPanelLoading(
  "grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_15rem]",
  "h-72 @2xl:h-0 @2xl:min-h-full"
);
const VideojsPlaylistLoading = createPanelLoading(
  "grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem]",
  "h-80 md:h-auto"
);
const UiSdkPlaylistLoading = createPanelLoading(
  "grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_17rem]",
  "h-80 @2xl:h-0 @2xl:min-h-full"
);
const VideojsTranscriptLoading = createPanelLoading(
  "grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem]",
  "h-72 md:h-auto"
);
const UiSdkTranscriptLoading = createPanelLoading(
  "grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_17rem]",
  "h-72 @2xl:h-0 @2xl:min-h-full"
);

const createExample = <State extends string>(
  Player: ComponentType<{ state?: State }>,
  state: NoInfer<State>
) =>
  function PlayerExample() {
    const ref = useRef<HTMLDivElement>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
      const element = ref.current;
      if (!element) {
        return;
      }

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            observer.disconnect();
            setReady(true);
          }
        },
        { rootMargin: "300px" }
      );

      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    return (
      <div ref={ref}>
        {ready ? (
          <Player state={state} />
        ) : (
          <div className="aspect-video bg-muted" />
        )}
      </div>
    );
  };

// HTML components register custom elements on import; resolve all preview modules only on the client.
const FieldPreview = dynamic(() => import("./component-previews/field"), {
  loading: PlayerLoading,
  ssr: false,
});

const FramePreview = dynamic(() => import("./component-previews/frame"), {
  loading: PlayerLoading,
  ssr: false,
});

const OffsetPreview = dynamic(() => import("./component-previews/offset"), {
  loading: PlayerLoading,
  ssr: false,
});

const PlatePreview = dynamic(() => import("./component-previews/plate"), {
  loading: PlateLoading,
  ssr: false,
});

const RedThreadPreview = dynamic(
  () => import("./component-previews/red-thread"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const SightlinePreview = dynamic(
  () => import("./component-previews/sightline"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const SlatePreview = dynamic(() => import("./component-previews/slate"), {
  loading: PlayerLoading,
  ssr: false,
});

const TactilePaperKeyPreview = dynamic(
  () => import("./component-previews/tactile-paper-key"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const ChapterListPreview = dynamic(
  () => import("./component-previews/videojs/chapter-list"),
  {
    loading: VideojsChapterListLoading,
    ssr: false,
  }
);

const ChapterListUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/chapter-list"),
  {
    loading: UiSdkChapterListLoading,
    ssr: false,
  }
);

const PlaybackSpeedMenuPreview = dynamic(
  () => import("./component-previews/videojs/playback-speed-menu"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const PlaybackSpeedMenuUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/playback-speed-menu"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const PlaylistPreview = dynamic(
  () => import("./component-previews/videojs/playlist"),
  {
    loading: VideojsPlaylistLoading,
    ssr: false,
  }
);

const PlaylistUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/playlist"),
  {
    loading: UiSdkPlaylistLoading,
    ssr: false,
  }
);

const SeekBarPreview = dynamic(
  () => import("./component-previews/videojs/seek-bar"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const SeekBarUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/seek-bar"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const TranscriptPreview = dynamic(
  () => import("./component-previews/videojs/transcript"),
  {
    loading: VideojsTranscriptLoading,
    ssr: false,
  }
);

const TranscriptUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/transcript"),
  {
    loading: UiSdkTranscriptLoading,
    ssr: false,
  }
);

const VolumeControlPreview = dynamic(
  () => import("./component-previews/videojs/volume-control"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const VolumeControlUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/volume-control"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const FrameSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/frame-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const FieldSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/field-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const SightlineSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/sightline-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const TactileSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/tactile-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const RedThreadSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/red-thread-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const SlateSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/slate-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const PlateSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/plate-skin"),
  {
    loading: PlateLoading,
    ssr: false,
  }
);

const OffsetSkinUiSdkPreview = dynamic(
  () => import("./component-previews/ui-sdk/offset-skin"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const players: Record<BaseName, Partial<Record<string, ComponentType>>> = {
  "ui-sdk": {
    "chapter-list": ChapterListUiSdkPreview,
    field: FieldSkinUiSdkPreview,
    "field-holiday-pine": createExample(FieldSkinUiSdkPreview, "holiday-pine"),
    "field-holiday-snow": createExample(FieldSkinUiSdkPreview, "holiday-snow"),
    "field-ink": createExample(FieldSkinUiSdkPreview, "ink"),
    "field-liquid": createExample(FieldSkinUiSdkPreview, "liquid"),
    "field-putty": createExample(FieldSkinUiSdkPreview, "putty"),
    frame: FrameSkinUiSdkPreview,
    "frame-captions": createExample(FrameSkinUiSdkPreview, "captions"),
    "frame-chapters": createExample(FrameSkinUiSdkPreview, "chapters"),
    "frame-default": createExample(FrameSkinUiSdkPreview, "none"),
    offset: OffsetSkinUiSdkPreview,
    "offset-duo": createExample(OffsetSkinUiSdkPreview, "duo"),
    "offset-onion": createExample(OffsetSkinUiSdkPreview, "onion"),
    "offset-wipe": createExample(OffsetSkinUiSdkPreview, "wipe"),
    plate: PlateSkinUiSdkPreview,
    "plate-auto": createExample(PlateSkinUiSdkPreview, "auto"),
    "plate-blueprint": createExample(PlateSkinUiSdkPreview, "blueprint"),
    "plate-night": createExample(PlateSkinUiSdkPreview, "night"),
    "plate-signal": createExample(PlateSkinUiSdkPreview, "signal"),
    "playback-speed-menu": PlaybackSpeedMenuUiSdkPreview,
    playlist: PlaylistUiSdkPreview,
    "red-thread": RedThreadSkinUiSdkPreview,
    "red-thread-accent": createExample(RedThreadSkinUiSdkPreview, "#3d7bff"),
    "seek-bar": SeekBarUiSdkPreview,
    sightline: SightlineSkinUiSdkPreview,
    "sightline-practice": createExample(SightlineSkinUiSdkPreview, "practice"),
    "sightline-watch": createExample(SightlineSkinUiSdkPreview, "watch"),
    slate: SlateSkinUiSdkPreview,
    "slate-accent": createExample(SlateSkinUiSdkPreview, "accent"),
    "slate-no-chapters": createExample(SlateSkinUiSdkPreview, "no-chapters"),
    tactile: TactileSkinUiSdkPreview,
    "tactile-bone": createExample(TactileSkinUiSdkPreview, "bone"),
    "tactile-graphite": createExample(TactileSkinUiSdkPreview, "graphite"),
    "tactile-stone": createExample(TactileSkinUiSdkPreview, "stone"),
    transcript: TranscriptUiSdkPreview,
    "volume-control": VolumeControlUiSdkPreview,
  },
  videojs: {
    "chapter-list": ChapterListPreview,
    field: FieldPreview,
    "field-holiday-pine": createExample(FieldPreview, "holiday-pine"),
    "field-holiday-snow": createExample(FieldPreview, "holiday-snow"),
    "field-ink": createExample(FieldPreview, "ink"),
    "field-liquid": createExample(FieldPreview, "liquid"),
    "field-putty": createExample(FieldPreview, "putty"),
    frame: FramePreview,
    "frame-captions": createExample(FramePreview, "captions"),
    "frame-chapters": createExample(FramePreview, "chapters"),
    "frame-default": createExample(FramePreview, "none"),
    offset: OffsetPreview,
    "offset-duo": createExample(OffsetPreview, "duo"),
    "offset-onion": createExample(OffsetPreview, "onion"),
    "offset-wipe": createExample(OffsetPreview, "wipe"),
    plate: PlatePreview,
    "plate-auto": createExample(PlatePreview, "auto"),
    "plate-blueprint": createExample(PlatePreview, "blueprint"),
    "plate-night": createExample(PlatePreview, "night"),
    "plate-signal": createExample(PlatePreview, "signal"),
    "playback-speed-menu": PlaybackSpeedMenuPreview,
    playlist: PlaylistPreview,
    "red-thread": RedThreadPreview,
    "red-thread-accent": createExample(RedThreadPreview, "#3d7bff"),
    "seek-bar": SeekBarPreview,
    sightline: SightlinePreview,
    "sightline-practice": createExample(SightlinePreview, "practice"),
    "sightline-watch": createExample(SightlinePreview, "watch"),
    slate: SlatePreview,
    "slate-accent": createExample(SlatePreview, "accent"),
    "slate-no-chapters": createExample(SlatePreview, "no-chapters"),
    tactile: TactilePaperKeyPreview,
    "tactile-bone": createExample(TactilePaperKeyPreview, "bone"),
    "tactile-graphite": createExample(TactilePaperKeyPreview, "graphite"),
    "tactile-stone": createExample(TactilePaperKeyPreview, "stone"),
    transcript: TranscriptPreview,
    "volume-control": VolumeControlPreview,
  },
};

const PANEL_PREVIEWS = new Set(["chapter-list", "playlist", "transcript"]);

export const ComponentPreview = ({
  base = DEFAULT_BASE,
  name,
  className,
}: {
  base?: BaseName;
  name: string;
  className?: string;
}) => {
  const Preview = players[base][name];
  if (!Preview) {
    throw new Error(`No ${base} preview registered for component: ${name}`);
  }

  const isPanel = PANEL_PREVIEWS.has(name);

  return (
    <div
      className={cn(
        isPanel
          ? "bg-background text-foreground not-first:mt-6"
          : "overflow-hidden rounded-xl border border-border bg-muted text-foreground not-first:mt-6",
        className
      )}
    >
      <Preview />
    </div>
  );
};
