"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { Toggle } from "@ui-sdk/react/toggle";

import { useSightline } from "../player";
import { formatClock } from "./format";
import { Icon } from "./icons";
import type { Label } from "./use-label";

/** Seconds the back button rewinds. */
const BACK_SECONDS = 5;

/**
 * Runs a media request without handing its promise to the button, which
 * would hold the button pending until playback starts or a seek lands.
 */
const settle = async (request: Promise<unknown>) => {
  try {
    await request;
  } catch {
    // Blocked by autoplay policy, or superseded by a newer request.
  }
};

const VolumeControl = ({ label }: { label: Label }) => {
  const store = useSightline();
  const { muted, volume, volumeAvailability } = useSightline((s) => ({
    muted: s.muted,
    volume: s.volume,
    volumeAvailability: s.volumeAvailability,
  }));
  const level = muted ? 0 : volume;

  return (
    <div className="sl-volume">
      <Toggle
        aria-label={label("Mute")}
        className="sl-icon"
        onPressedChange={(pressed) => {
          store.setMuted(pressed);
          if (!pressed && volume === 0) {
            store.setVolume(0.5);
          }
        }}
        pressed={level === 0}
      >
        <Icon name={level === 0 ? "muted" : "volume"} />
      </Toggle>
      {volumeAvailability !== "unsupported" && (
        <Slider<number>
          className="sl-volume-slider"
          format={{ style: "percent" }}
          max={1}
          min={0}
          onValueChange={(next) => {
            store.setVolume(next);
            if (muted && next > 0) {
              store.setMuted(false);
            }
          }}
          step={0.05}
          thumbAlignment="edge"
          value={level}
        >
          <SliderControl className="sl-volume-control">
            <SliderTrack className="sl-volume-track">
              <SliderIndicator className="sl-volume-fill" />
            </SliderTrack>
            <SliderThumb
              aria-label={label("Volume")}
              className="sl-volume-thumb"
            />
          </SliderControl>
        </Slider>
      )}
    </div>
  );
};

/** Play, rewind, time, volume, captions and fullscreen. */
export const Transport = ({ label }: { label: Label }) => {
  const store = useSightline();
  const state = useSightline((s) => ({
    currentTime: s.currentTime,
    duration: s.duration,
    fullscreen: s.isFullscreen,
    fullscreenAvailability: s.fullscreenAvailability,
    hasCaptions: s.textTrackList.some(
      (track) => track.kind === "captions" || track.kind === "subtitles"
    ),
    paused: s.paused,
    streamType: s.streamType,
    subtitlesShowing: s.subtitlesShowing,
  }));

  const togglePaused = () => {
    if (state.paused) {
      settle(store.play());
    } else {
      store.pause();
    }
  };

  const rewind = () => {
    settle(store.seek(Math.max(0, state.currentTime - BACK_SECONDS)));
  };

  const toggleFullscreen = () => {
    settle(
      state.fullscreen ? store.exitFullscreen() : store.requestFullscreen()
    );
  };
  return (
    <div
      aria-label={label("Playback controls")}
      className="sl-transport"
      role="group"
    >
      <Button
        aria-label={state.paused ? label("Play") : label("Pause")}
        className="sl-icon sl-play"
        onClick={togglePaused}
      >
        <Icon name={state.paused ? "play" : "pause"} />
      </Button>
      <Button
        aria-label={label("Back 5 seconds")}
        className="sl-icon sl-back"
        onClick={rewind}
      >
        <span aria-hidden="true">
          ↶<small>5</small>
        </span>
      </Button>
      <span className="sl-time">
        <span>{formatClock(state.currentTime)}</span>
        <span className="sl-time-divider">/</span>
        <span>
          {state.streamType === "live"
            ? label("Live")
            : formatClock(state.duration)}
        </span>
      </span>
      <span className="sl-spacer" />
      <VolumeControl label={label} />
      {state.hasCaptions && (
        <Toggle
          aria-label={label("Captions")}
          className="sl-icon sl-cc"
          onPressedChange={(pressed) => store.toggleSubtitles(pressed)}
          pressed={state.subtitlesShowing}
        >
          <Icon name="captions" />
          <span className="sl-active-dot" />
        </Toggle>
      )}
      <Button
        aria-label={
          state.fullscreen
            ? label("Exit fullscreen")
            : label("Enter fullscreen")
        }
        className="sl-icon"
        disabled={state.fullscreenAvailability !== "available"}
        onClick={toggleFullscreen}
      >
        <Icon name={state.fullscreen ? "exit" : "fullscreen"} />
      </Button>
    </div>
  );
};
