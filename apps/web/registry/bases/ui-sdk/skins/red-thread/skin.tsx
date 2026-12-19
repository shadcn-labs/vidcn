"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { Toggle } from "@ui-sdk/react/toggle";
import { Container } from "@videojs/react";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

import { useRedThreadPlayer } from "./player";
import { mountRedThread, settle } from "./thread";
import type { RedThread } from "./thread";

import "./skin.css";

export interface RedThreadSkinProps {
  /** The `<Video>` the skin plays. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** The thread colour, written to `--media-accent-color`. Defaults to #ff4530. */
  accent?: string;
}

/** Seconds the arrow keys move the playhead, on the thread and as hotkeys. */
const SEEK_STEP = 5;
const SEEK_KEYS: Record<string, number> = {
  ArrowLeft: -SEEK_STEP,
  ArrowRight: SEEK_STEP,
  j: -10,
  l: 10,
};
const VOLUME_KEYS: Record<string, number> = { ArrowDown: -0.1, ArrowUp: 0.1 };
const SLIDER_ARROWS: Record<string, 1 | -1> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};
/** Keys a focused slider answers itself. */
const SLIDER_KEYS: Record<string, true> = {
  ArrowDown: true,
  ArrowLeft: true,
  ArrowRight: true,
  ArrowUp: true,
  End: true,
  Home: true,
  PageDown: true,
  PageUp: true,
};
const ERROR_TEXT: Record<number, string> = {
  1: "You stopped media playback before it finished.",
  2: "This media could not be loaded due to a network or server issue.",
  3: "This media could not be played. It may be corrupted, or your browser may not support its format.",
  4: "This media could not be loaded. It may be unavailable, or your browser may not support its format.",
  5: "This media could not be played because it could not be decrypted.",
};

/** Digital time like the Video.js time display: m:ss, or h:mm:ss when the media runs an hour or more. */
const clock = (seconds: number, guide: number) => {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const ss = String(total % 60).padStart(2, "0");
  const m = Math.floor(total / 60) % 60;
  if (guide >= 3600) {
    return `${Math.floor(total / 3600)}:${String(m).padStart(2, "0")}:${ss}`;
  }
  return `${Math.floor(total / 60)}:${ss}`;
};

/**
 * Red Thread: the whole player is one piece of string drawn on a canvas. UI SDK controls lie invisibly under
 * the drawing, so the thread, the cord and the icons work by keyboard and assistive technology too.
 */
export const RedThreadSkin = ({
  accent,
  children,
  className,
  style,
}: RedThreadSkinProps) => {
  const store = useRedThreadPlayer();
  const paused = useRedThreadPlayer((s) => s.paused);
  const ended = useRedThreadPlayer((s) => s.ended);
  const muted = useRedThreadPlayer((s) => s.muted);
  const volume = useRedThreadPlayer((s) => s.volume);
  const volumeFixed = useRedThreadPlayer(
    (s) => s.volumeAvailability === "unsupported"
  );
  const currentTime = useRedThreadPlayer((s) => s.currentTime);
  const rawDuration = useRedThreadPlayer((s) => s.duration);
  const subtitlesShowing = useRedThreadPlayer((s) => s.subtitlesShowing);
  const hasCaptions = useRedThreadPlayer((s) =>
    s.textTrackList.some(
      (track) => track.kind === "captions" || track.kind === "subtitles"
    )
  );
  const isFullscreen = useRedThreadPlayer((s) => s.isFullscreen);
  const fullscreenUnsupported = useRedThreadPlayer(
    (s) => s.fullscreenAvailability === "unsupported"
  );
  const controlsVisible = useRedThreadPlayer((s) => s.controlsVisible);
  const error = useRedThreadPlayer((s) => s.error);
  // The poster stays over the picture until playback starts, like the original's media-poster.
  const poster = useRedThreadPlayer((s) => (s.started ? "" : s.poster));

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captionsRef = useRef<HTMLDivElement>(null);
  const captionsButtonRef = useRef<HTMLButtonElement>(null);
  const chapterRef = useRef<HTMLSpanElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const muteButtonRef = useRef<HTMLButtonElement>(null);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const timeSliderRef = useRef<HTMLDivElement>(null);
  const volumeSliderRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<RedThread | null>(null);

  // The value a key or drag holds until the media has seeked there, so the slider never jumps back mid-seek.
  const [held, setHeld] = useState<number | null>(null);
  const request = useRef(0);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!(canvas && container)) {
      return;
    }
    const controller = new AbortController();
    threadRef.current = mountRedThread({
      canvas,
      container,
      parts: {
        captions: captionsRef,
        captionsButton: captionsButtonRef,
        chapter: chapterRef,
        fullscreenButton: fullscreenButtonRef,
        muteButton: muteButtonRef,
        playButton: playButtonRef,
        timeSlider: timeSliderRef,
        volumeSlider: volumeSliderRef,
      },
      signal: controller.signal,
      store,
    });
    return () => {
      controller.abort();
      threadRef.current = null;
    };
  }, [store]);

  useEffect(() => {
    threadRef.current?.restyle();
  }, [accent]);

  const duration =
    Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
  const seekValue = held ?? Math.min(currentTime, duration);

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    try {
      await store.seek(target);
    } catch {
      // Superseded; the player already moved on.
    }
    if (id === request.current) {
      setHeld(null);
    }
  };

  const togglePaused = () => {
    if (store.paused) {
      settle(store.play());
    } else {
      store.pause();
    }
  };

  // Plain arrows move five seconds, like the original's thread. The slider's own step stays fine so Page Up/Down
  // and Shift+arrows (its `largeStep`) and Home/End still answer.
  const handleSeekKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = SLIDER_ARROWS[event.key];
    if (
      !(duration && direction) ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    seekTo(Math.min(duration, Math.max(0, seekValue + SEEK_STEP * direction)));
  };

  const seekBy = (target: number) => {
    if (!duration) {
      return;
    }
    const time = Math.min(duration, Math.max(0, target));
    settle(store.seek(time));
    setAnnouncement(`Seeked to ${clock(time, duration)}`);
  };

  /** The original's hotkeys, scoped to the player. Fullscreen (`f`) is the canvas's: it plays the stretch first. */
  const runHotkey = (key: string) => {
    if (key === " " || key === "k") {
      setAnnouncement(store.paused ? "Playing" : "Paused");
      togglePaused();
    } else if (key === "m") {
      store.setMuted(!store.muted);
      setAnnouncement(store.muted ? "Unmuted" : "Muted");
    } else if (key === "c") {
      setAnnouncement(store.toggleSubtitles() ? "Captions on" : "Captions off");
    } else if (key in SEEK_KEYS) {
      seekBy(store.currentTime + SEEK_KEYS[key]);
    } else if (key in VOLUME_KEYS) {
      const next = store.setVolume(
        Math.min(1, Math.max(0, store.volume + VOLUME_KEYS[key]))
      );
      if (store.muted && next > 0) {
        store.setMuted(false);
      }
      setAnnouncement(`Volume ${Math.round(next * 100)}%`);
    } else if (key === "Home") {
      seekBy(0);
    } else if (key === "End") {
      seekBy(duration);
    } else if (/^\d$/.test(key)) {
      seekBy((duration * Number(key)) / 10);
    } else {
      return false;
    }
    return true;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      return;
    }
    const target = event.target as HTMLElement;
    const { key } = event;
    if (
      target.closest(
        'input:not([type="range"]), textarea, select, [contenteditable="true"]'
      ) ||
      ((key === " " || key === "Enter") && target.closest("button, a[href]")) ||
      (SLIDER_KEYS[key] && target.closest('input[type="range"]'))
    ) {
      return;
    }
    if (runHotkey(key.length === 1 ? key.toLowerCase() : key)) {
      event.preventDefault();
    }
  };

  let playLabel = "Pause";
  if (ended) {
    playLabel = "Replay";
  } else if (paused) {
    playLabel = "Play";
  }

  return (
    <Container
      className={className ? `rt-skin ${className}` : "rt-skin"}
      onKeyDown={handleKeyDown}
      ref={containerRef}
      style={
        accent
          ? ({ "--media-accent-color": accent, ...style } as CSSProperties)
          : style
      }
    >
      {children}
      {poster && (
        // oxlint-disable-next-line nextjs/no-img-element -- registry code runs outside Next.js too.
        <img alt="" className="rt-poster" decoding="async" src={poster} />
      )}
      <div aria-hidden="true" className="rt-captions" ref={captionsRef}>
        <span />
      </div>
      <div className="rt-thread">
        <canvas aria-hidden="true" ref={canvasRef} />
      </div>
      <div className="rt-controls">
        <div className="rt-top" data-visible={controlsVisible ? "" : undefined}>
          <span className="rt-time">
            {clock(seekValue, duration)} / {clock(duration, duration)}
          </span>
          <span className="rt-chapter" ref={chapterRef} />
          <span className="rt-spacer" />
          {hasCaptions && (
            <Toggle
              aria-label="Captions"
              className="rt-button rt-captions-button"
              onPointerEnter={() =>
                threadRef.current?.hoverIcon("captions", true)
              }
              onPointerLeave={() =>
                threadRef.current?.hoverIcon("captions", false)
              }
              onPressedChange={(pressed) => store.toggleSubtitles(pressed)}
              pressed={subtitlesShowing}
              ref={captionsButtonRef}
            />
          )}
          {!fullscreenUnsupported && (
            <Button
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="rt-button rt-fullscreen-button"
              onClick={() => {
                if (!threadRef.current?.toggleFullscreen()) {
                  settle(
                    store.isFullscreen
                      ? store.exitFullscreen()
                      : store.requestFullscreen()
                  );
                }
              }}
              onPointerEnter={() =>
                threadRef.current?.hoverIcon("fullscreen", true)
              }
              onPointerLeave={() =>
                threadRef.current?.hoverIcon("fullscreen", false)
              }
              ref={fullscreenButtonRef}
            />
          )}
          <Toggle
            aria-label="Mute"
            className="rt-button rt-mute-button"
            onPressedChange={(pressed) => store.setMuted(pressed)}
            pressed={muted}
            ref={muteButtonRef}
          />
          {!volumeFixed && (
            <Slider<number>
              className="rt-volume-slider"
              format={{ style: "percent" }}
              max={1}
              min={0}
              onValueChange={(next) => {
                store.setVolume(next);
                if (store.muted && next > 0) {
                  store.setMuted(false);
                }
              }}
              orientation="vertical"
              ref={volumeSliderRef}
              step={0.05}
              value={muted ? 0 : volume}
            >
              <SliderControl>
                <SliderTrack />
                <SliderThumb aria-label="Volume" />
              </SliderControl>
            </Slider>
          )}
        </div>
        <Button
          aria-label={playLabel}
          className="rt-button rt-play-button"
          onClick={togglePaused}
          ref={playButtonRef}
        />
        <Slider<number>
          className="rt-time-slider"
          disabled={!duration}
          format={(seconds) =>
            `${clock(seconds, duration)} of ${clock(duration, duration)}`
          }
          largeStep={10}
          max={duration || 1}
          min={0}
          onKeyDownCapture={handleSeekKeyDownCapture}
          onValueChange={setHeld}
          onValueCommit={seekTo}
          ref={timeSliderRef}
          step={0.01}
          value={seekValue}
        >
          <SliderControl>
            <SliderTrack />
            <SliderThumb aria-label="Seek" />
          </SliderControl>
        </Slider>
      </div>
      <Dialog
        modal="trap-focus"
        onOpenChange={(open) => {
          if (!open) {
            store.dismissError();
          }
        }}
        open={Boolean(error)}
      >
        <DialogBackdrop className="rt-dialog-backdrop" />
        <DialogContent className="rt-dialog" inline role="alertdialog">
          <DialogTitle className="rt-dialog-title">
            Something went wrong.
          </DialogTitle>
          <DialogDescription className="rt-dialog-description">
            {(error && (ERROR_TEXT[error.code] ?? error.message)) ||
              "An unexpected error occurred."}
          </DialogDescription>
          <DialogClose className="rt-dialog-close">OK</DialogClose>
        </DialogContent>
      </Dialog>
      <output aria-live="polite" className="rt-status">
        {announcement}
      </output>
    </Container>
  );
};
