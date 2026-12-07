"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const PlayerLoading = () => (
  <output className="grid aspect-video place-items-center bg-neutral-950 text-sm text-neutral-300">
    Loading player…
  </output>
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
        {ready ? <Player state={state} /> : <div className="aspect-video" />}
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

const SightlinePreview = dynamic(
  () => import("./component-previews/sightline"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const TactilePaperKeyPreview = dynamic(
  () => import("./component-previews/tactile-paper-key"),
  {
    loading: PlayerLoading,
    ssr: false,
  }
);

const players: Partial<Record<string, ComponentType>> = {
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
  sightline: SightlinePreview,
  "sightline-practice": createExample(SightlinePreview, "practice"),
  "sightline-watch": createExample(SightlinePreview, "watch"),
  tactile: TactilePaperKeyPreview,
  "tactile-bone": createExample(TactilePaperKeyPreview, "bone"),
  "tactile-graphite": createExample(TactilePaperKeyPreview, "graphite"),
  "tactile-stone": createExample(TactilePaperKeyPreview, "stone"),
};

export const ComponentPreview = ({
  name,
  className,
}: {
  name: string;
  className?: string;
}) => {
  const Preview = players[name];
  if (!Preview) {
    throw new Error(`No preview registered for component: ${name}`);
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl bg-neutral-950 text-white not-first:mt-6",
        className
      )}
    >
      <Preview />
    </div>
  );
};
