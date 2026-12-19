"use client";

/*
 * Slate: a video player dressed as a film-set clapperboard. UI SDK variant.
 * Copyright 2026 Ammar Yasir
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: the original HTML markup rebuilt in React. Buttons,
 * toggles, the timeline, the volume popover, tooltips and the settings menu are
 * UI SDK behaviors driven by the Video.js player store.
 */
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Popover, PopoverContent } from "@ui-sdk/react/popover";
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import type { SliderValueChangeDetails } from "@ui-sdk/react/slider";
import { Toggle } from "@ui-sdk/react/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { Container, useContainer } from "@videojs/react";
import type { MediaTextCue } from "@videojs/react";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactElement, ReactNode } from "react";

import {
  CoreBufferingIndicator,
  CoreControlsBackdrop,
  CoreControlsContent,
  CoreControlsGroup,
  CoreControlsRoot,
  CoreGesture,
  CoreHotkey,
  CoreStatusAnnouncer,
  CoreTitle,
} from "../../lib/core-behaviors";

import {
  CaptionsOffIcon,
  CaptionsOnIcon,
  CheckIcon,
  ChevronIcon,
  FullscreenEnterIcon,
  FullscreenExitIcon,
  GearIcon,
  PauseIcon,
  PipEnterIcon,
  PipExitIcon,
  PlayIcon,
  RestartIcon,
  SeekIcon,
  SpeedIcon,
  SpinnerIcon,
  SwitchesIcon,
  VolumeHighIcon,
  VolumeOffIcon,
} from "./icons";
import {
  SlateSceneCell,
  SlateSoundCell,
  SlateSpeedCell,
  SlateTimecode,
  findScene,
  formatTimecode,
  trySeek,
  useTake,
} from "./readouts";
import { useSlate } from "../player";
import { playClap } from "./sound";
import "../styles/video/slate.css";
import "./skin.css";
import "./slate.css";

export interface SlateSkinProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Restyles the production-yellow accent. */
  accent?: string;
  /** Loads Archivo, JetBrains Mono and Permanent Marker from Google Fonts on mount. Defaults to `true`. */
  fonts?: boolean;
}

const FONT_STYLESHEET_ID = "slate-skin-fonts";
const FONT_STYLESHEET_URL =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,500..800&family=JetBrains+Mono:wght@500;700&family=Permanent+Marker&display=swap";
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SEEK_STEP = 10;
const SCRUB_INTERVAL = 150;
const VOLUME_CLOSE_MS = 100;

const flag = (on: boolean) => (on ? "" : undefined);

const attempt = async (request: () => Promise<unknown> | undefined) => {
  try {
    await request();
  } catch {
    // Blocked autoplay or a refused fullscreen: the button stays usable.
  }
};

interface TipProps {
  label: ReactNode;
  shortcut?: string;
  side?: "top" | "bottom";
  trigger: ReactElement;
  children: ReactNode;
}

const Tip = ({ label, shortcut, side = "top", trigger, children }: TipProps) => {
  const container = useContainer();
  return (
    <Tooltip container={container} shortcut={shortcut}>
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent
        className={clsx(
          "media-popup media-popup-safe-area media-tooltip-popup",
          side === "bottom" && "media-tooltip-screen-popup"
        )}
        side={side}
        sideOffset={8}
      >
        <span>{label}</span>
        {shortcut ? <TooltipShortcut className="media-tooltip-shortcut" /> : null}
      </TooltipContent>
    </Tooltip>
  );
};

const usePlayback = () => {
  const state = useSlate((s) => ({
    ended: s.ended,
    muted: s.muted,
    pause: s.pause,
    paused: s.paused,
    play: s.play,
    seek: s.seek,
    started: s.started,
    volume: s.volume,
  }));
  const toggle = async () => {
    if (state.ended) {
      await attempt(() => state.seek(0));
      await attempt(state.play);
    } else if (state.paused) {
      await attempt(state.play);
    } else {
      state.pause();
    }
  };
  let label = state.paused ? "Play" : "Pause";
  if (state.ended) {
    label = "Replay";
  }
  return { ...state, label, toggle };
};

const PlayIcons = ({ className }: { className: string }) => (
  <>
    <RestartIcon className={clsx(className, "media-play-button-restart-icon")} />
    <PlayIcon className={clsx(className, "media-play-button-play-icon")} />
    <PauseIcon className={clsx(className, "media-play-button-pause-icon")} />
  </>
);

const PlayButton = ({
  className,
  iconClassName = "media-button-icon-base",
  tip = true,
}: {
  className?: string;
  iconClassName?: string;
  tip?: boolean;
}) => {
  const playback = usePlayback();
  const buttonProps = {
    "aria-label": playback.label,
    className: clsx("media-button media-play-button", className),
    "data-ended": flag(playback.ended),
    "data-paused": flag(playback.paused),
    "data-started": flag(playback.started),
    onClick: playback.toggle,
  };
  const icons = <PlayIcons className={iconClassName} />;
  // The centre key has no tooltip, like the original.
  if (!tip) {
    return <Button {...buttonProps}>{icons}</Button>;
  }
  return (
    <Tip label={playback.label} shortcut="k" trigger={<Button {...buttonProps} />}>
      {icons}
    </Tip>
  );
};

const CenterSeek = ({ seconds }: { seconds: number }) => {
  const { currentTime, seek } = useSlate((s) => ({
    currentTime: s.currentTime,
    seek: s.seek,
  }));
  const back = seconds < 0;
  return (
    <Button
      aria-label={back ? `Back ${-seconds} seconds` : `Forward ${seconds} seconds`}
      className="media-button video-controls-center-button video-controls-center-seek"
      data-direction={back ? "backward" : "forward"}
      onClick={() => trySeek(seek, Math.max(0, currentTime + seconds))}
    >
      <div className="media-seek-button-content">
        <SeekIcon
          className={clsx(
            "media-button-icon video-controls-center-seek-icon",
            back && "media-seek-button-backward-icon"
          )}
        />
        <span
          className={clsx(
            "media-seek-button-label",
            back ? "media-seek-button-backward-label" : "media-seek-button-forward-label"
          )}
        >
          {Math.abs(seconds)}
        </span>
      </div>
    </Button>
  );
};

/** Clap the sticks to roll, lift them to cut: a pointer shortcut for the play button. */
const Clapper = () => {
  const playback = usePlayback();
  return (
    <div
      aria-hidden="true"
      className="slate-clapper slate-sticks"
      onClick={() => {
        if (playback.paused || playback.ended) {
          if (!playback.muted) {
            playClap(playback.volume);
          }
          attempt(playback.play);
        } else {
          playback.pause();
        }
      }}
      onPointerUp={(event) => event.stopPropagation()}
    >
      <span className="slate-stick slate-stick-top" />
      <span className="slate-stick slate-stick-base" />
    </div>
  );
};

/** The timeline: one band per chapter, with buffer, fill, thumb and a hover preview. */
const TimeSlider = () => {
  const { buffered, chapters, currentTime, duration, seek, streamType } =
    useSlate((s) => ({
      buffered: s.buffered,
      chapters: s.chaptersCues,
      currentTime: s.currentTime,
      duration: s.duration,
      seek: s.seek,
      streamType: s.streamType,
    }));
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ ratio: number; x: number } | null>(
    null
  );
  const lastScrub = useRef(0);
  const request = useRef(0);

  const seekable =
    streamType !== "live" && Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const value = held ?? (seekable ? Math.min(currentTime, max) : 0);
  const bufferedEnd =
    buffered.find(([start, end]) => start <= value && value <= end)?.[1] ?? 0;
  const percent = (time: number) => `${(time / max) * 100}%`;
  const bands: { start: number; end: number }[] =
    seekable && chapters.length > 0
      ? chapters.map((cue: MediaTextCue) => ({
          end: Math.min(cue.endTime, max),
          start: cue.startTime,
        }))
      : [{ end: max, start: 0 }];
  const pointerTime = pointer ? pointer.ratio * max : 0;
  const pointerScene = pointer ? findScene(chapters, pointerTime) : -1;
  const pointerCode = formatTimecode(pointerTime);

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await trySeek(seek, target);
    if (id === request.current) {
      setHeld(null);
    }
  };

  const onValueChange = (next: number, details: SliderValueChangeDetails) => {
    setHeld(next);
    const now = performance.now();
    if (details.reason === "drag" && now - lastScrub.current >= SCRUB_INTERVAL) {
      lastScrub.current = now;
      trySeek(seek, next);
    }
  };

  return (
    <div className="video-controls-slider-row">
      <Slider<number>
        className="media-time-slider"
        data-pointing={flag(pointer !== null)}
        disabled={!seekable}
        format={(seconds) => `${Math.round(seconds)} seconds of ${Math.round(duration)}`}
        largeStep={SEEK_STEP}
        max={max}
        min={0}
        onValueChange={onValueChange}
        onValueCommit={seekTo}
        step={1}
        style={
          {
            "--media-slider-buffer": percent(bufferedEnd),
            "--media-slider-fill": percent(value),
            "--media-slider-pointer": percent(pointerTime),
            "--media-slider-preview-x": `${pointer?.x ?? 0}px`,
          } as CSSProperties
        }
        thumbAlignment="edge"
        value={value}
      >
        <SliderControl
          className="media-time-slider-control"
          onPointerLeave={() => setPointer(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
            setPointer({ ratio: rect.width ? x / rect.width : 0, x });
          }}
        >
          <div className="media-time-slider-chapters">
            {bands.map((band) => (
              <div
                className="media-time-slider-chapter"
                key={band.start}
                style={
                  {
                    "--media-slider-chapter-end": percent(band.end),
                    "--media-slider-chapter-start": percent(band.start),
                  } as CSSProperties
                }
              >
                <SliderTrack className="media-time-slider-track">
                  <div className="media-time-slider-buffer" />
                  <div className="media-time-slider-fill" />
                </SliderTrack>
              </div>
            ))}
          </div>
          <SliderThumb aria-label="Seek" className="media-time-slider-thumb" />
          {pointer && seekable ? (
            <div className="media-time-slider-preview">
              <div className="media-time-slider-preview-meta">
                <div className="media-time-slider-preview-label">
                  <span className="media-time-slider-value">
                    {pointerCode.hours}
                    {pointerCode.rest}
                  </span>
                  <span className="media-time-slider-chapter-title">
                    {pointerScene >= 0 ? chapters[pointerScene]?.text : ""}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </SliderControl>
      </Slider>
    </div>
  );
};

/** Mute key with a hover popover holding the vertical volume fader. */
const Volume = () => {
  const container = useContainer();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const closeTimer = useRef(0);
  const [open, setOpen] = useState(false);
  const { muted, setMuted, setVolume, volume, volumeAvailability } = useSlate(
    (s) => ({
      muted: s.muted,
      setMuted: s.setMuted,
      setVolume: s.setVolume,
      volume: s.volume,
      volumeAvailability: s.volumeAvailability,
    })
  );
  const level = muted ? 0 : volume;
  const label = muted ? "Unmute" : "Mute";

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), VOLUME_CLOSE_MS);
  };

  return (
    <div
      className="slate-volume"
      onPointerEnter={show}
      onPointerLeave={hide}
    >
      <Toggle
        aria-label={label}
        className="media-button media-mute-button"
        data-muted={flag(level === 0)}
        onFocus={show}
        onPressedChange={(pressed) => {
          setMuted(pressed);
          if (!pressed && volume === 0) {
            setVolume(0.5);
          }
        }}
        pressed={level === 0}
        ref={setAnchor}
      >
        <VolumeOffIcon className="media-button-icon media-mute-button-off-icon" />
        <VolumeHighIcon className="media-button-icon media-mute-button-high-icon" />
      </Toggle>
      {volumeAvailability === "available" ? (
        <Popover container={container} onOpenChange={setOpen} open={open}>
          <PopoverContent
            anchor={anchor}
            className="media-popup media-popup-safe-area media-volume-popover-popup"
            finalFocus="none"
            initialFocus="none"
            onPointerEnter={show}
            onPointerLeave={hide}
            side="top"
            sideOffset={8}
          >
            <Slider<number>
              className="media-volume-slider"
              format={(v) => `${Math.round(v * 100)}%`}
              max={1}
              min={0}
              onValueChange={(next) => {
                setVolume(next);
                if (muted && next > 0) {
                  setMuted(false);
                }
              }}
              orientation="vertical"
              step={0.05}
              style={{ "--media-slider-fill": `${level * 100}%` } as CSSProperties}
              thumbAlignment="edge"
              value={level}
            >
              <SliderControl className="media-volume-slider-control">
                <SliderTrack className="media-volume-slider-track">
                  <div className="media-volume-slider-fill" />
                </SliderTrack>
                <SliderThumb aria-label="Volume" className="media-volume-slider-thumb" />
              </SliderControl>
            </Slider>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
};

const CaptionsButton = () => {
  const { showing, toggle, tracks } = useSlate((s) => ({
    showing: s.subtitlesShowing,
    toggle: s.toggleSubtitles,
    tracks: s.textTrackList,
  }));
  const available = tracks.some(
    (track) => track.kind === "captions" || track.kind === "subtitles"
  );
  const label = showing ? "Disable captions" : "Enable captions";
  return (
    <Tip
      label={available ? label : "No captions"}
      shortcut={available ? "c" : undefined}
      trigger={
        <Toggle
          aria-label={label}
          className="media-button media-captions-button"
          data-active={flag(showing)}
          data-availability={available ? "available" : "unavailable"}
          disabled={!available}
          focusableWhenDisabled
          onPressedChange={(pressed) => toggle(pressed)}
          pressed={showing}
        />
      }
    >
      <CaptionsOffIcon className="media-button-icon media-captions-button-off-icon" />
      <CaptionsOnIcon className="media-button-icon media-captions-button-on-icon" />
    </Tip>
  );
};

const PipButton = () => {
  const pip = useSlate((s) => ({
    active: s.isPictureInPicture,
    availability: s.pictureInPictureAvailability,
    enter: s.requestPictureInPicture,
    exit: s.exitPictureInPicture,
  }));
  if (pip.availability === "unsupported") {
    return null;
  }
  const label = pip.active ? "Exit picture-in-picture" : "Picture-in-picture";
  return (
    <Tip
      label={label}
      shortcut="i"
      side="bottom"
      trigger={
        <Toggle
          aria-label={label}
          className="media-button media-pip-button"
          data-pip={flag(pip.active)}
          disabled={pip.availability !== "available"}
          onPressedChange={() => attempt(pip.active ? pip.exit : pip.enter)}
          pressed={pip.active}
        />
      }
    >
      <PipEnterIcon className="media-button-icon media-pip-button-enter-icon" />
      <PipExitIcon className="media-button-icon media-pip-button-exit-icon" />
    </Tip>
  );
};

const FullscreenButton = () => {
  const fs = useSlate((s) => ({
    active: s.isFullscreen,
    availability: s.fullscreenAvailability,
    enter: s.requestFullscreen,
    exit: s.exitFullscreen,
  }));
  const label = fs.active ? "Exit fullscreen" : "Enter fullscreen";
  return (
    <Tip
      label={label}
      shortcut="f"
      trigger={
        <Toggle
          aria-label={label}
          className="media-button media-fullscreen-button"
          data-fullscreen={flag(fs.active)}
          disabled={fs.availability !== "available"}
          onPressedChange={() => attempt(fs.active ? fs.exit : fs.enter)}
          pressed={fs.active}
        />
      }
    >
      <FullscreenEnterIcon className="media-button-icon media-fullscreen-button-enter-icon" />
      <FullscreenExitIcon className="media-button-icon media-fullscreen-button-exit-icon" />
    </Tip>
  );
};

interface SubmenuOption {
  value: string;
  label: string;
}

const Submenu = ({
  icon,
  label,
  hint,
  options,
  value,
  onValueChange,
}: {
  icon: ReactNode;
  label: string;
  hint: string;
  options: SubmenuOption[];
  value: string;
  onValueChange: (value: string) => void;
}) => (
  <MenuSub>
    <MenuSubTrigger className="media-menu-item">
      {icon}
      <span>{label}</span>
      <span className="media-menu-hint">
        <span className="media-menu-hint-label">{hint}</span>
        <ChevronIcon className="media-menu-forward-chevron" />
      </span>
    </MenuSubTrigger>
    <MenuSubContent className="media-popup media-popup-safe-area media-menu-popup">
      <div className="media-menu-content">
        <span className="media-menu-back-item">
          <ChevronIcon className="media-menu-back-chevron" />
          <span>{label}</span>
        </span>
        <MenuSeparator className="media-menu-separator" />
        <MenuRadioGroup
          className="media-menu-radio-group"
          onValueChange={onValueChange}
          value={value}
        >
          {options.map((option) => (
            <MenuRadioItem
              className="media-menu-radio-item"
              key={option.value}
              label={option.label}
              value={option.value}
            >
              <span>{option.label}</span>
              <MenuItemIndicator className="media-menu-indicator" keepMounted>
                <CheckIcon className="media-menu-radio-icon" />
              </MenuItemIndicator>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </div>
    </MenuSubContent>
  </MenuSub>
);

/** Settings: quality, speed and captions. */
const SettingsMenu = () => {
  const container = useContainer();
  const state = useSlate((s) => ({
    activeRendition: s.activeVideoRendition,
    rate: s.playbackRate,
    renditions: s.videoRenditionList,
    selectRendition: s.selectVideoRendition,
    selectTrack: s.selectSubtitlesTrack,
    setRate: s.setPlaybackRate,
    tracks: s.textTrackList,
  }));
  const captions = state.tracks.filter(
    (track) => track.kind === "captions" || track.kind === "subtitles"
  );
  const showing = captions.find((track) => track.mode === "showing");
  const rateLabel = (rate: number) => (rate === 1 ? "Normal" : `${rate}×`);

  return (
    <Menu container={container}>
      <Tip
        label="Settings"
        trigger={<MenuTrigger aria-label="Settings" className="media-button" />}
      >
        <GearIcon className="media-button-icon" />
      </Tip>
      <MenuContent
        align="end"
        className="media-popup media-popup-safe-area media-menu-popup"
        side="top"
        sideOffset={8}
      >
        <div className="media-menu-content">
          {state.renditions.length > 0 ? (
            <Submenu
              hint={state.activeRendition ? `${state.activeRendition.height}p` : "Auto"}
              icon={<SwitchesIcon className="media-menu-trigger-icon" />}
              label="Quality"
              onValueChange={state.selectRendition}
              options={state.renditions.map((rendition) => ({
                label: `${rendition.height}p`,
                value: rendition.id,
              }))}
              value={state.activeRendition?.id ?? ""}
            />
          ) : null}
          <Submenu
            hint={rateLabel(state.rate)}
            icon={<SpeedIcon className="media-menu-trigger-icon" />}
            label="Speed"
            onValueChange={(value) => state.setRate(Number(value))}
            options={RATES.map((rate) => ({
              label: rateLabel(rate),
              value: String(rate),
            }))}
            value={String(state.rate)}
          />
          {captions.length > 0 ? (
            <Submenu
              hint={showing?.label || "Off"}
              icon={<CaptionsOffIcon className="media-menu-trigger-icon" />}
              label="Captions"
              onValueChange={(value) =>
                state.selectTrack(value === "off" ? null : value)
              }
              options={[
                { label: "Off", value: "off" },
                ...captions.map((track) => ({
                  label: track.label || track.id,
                  value: track.id,
                })),
              ]}
              value={showing?.id ?? "off"}
            />
          ) : null}
        </div>
      </MenuContent>
    </Menu>
  );
};

const ErrorDialog = () => {
  const { dismiss, error, play } = useSlate((s) => ({
    dismiss: s.dismissError,
    error: s.error,
    play: s.play,
  }));
  if (!error) {
    return null;
  }
  return (
    <>
      <div className="media-dialog-backdrop" />
      <div
        aria-describedby="slate-error-text"
        aria-labelledby="slate-error-title"
        className="media-dialog-popup"
        role="alertdialog"
      >
        <span aria-hidden="true" className="slate-label slate-dialog-label">
          No good · Take again
        </span>
        <p className="media-dialog-title" id="slate-error-title">
          Something went wrong
        </p>
        <p className="media-dialog-description" id="slate-error-text">
          {error.message || "This video can’t be played right now."}
        </p>
        <Button
          className="media-button media-dialog-close"
          onClick={() => {
            dismiss();
            attempt(play);
          }}
        >
          Try again
        </Button>
      </div>
    </>
  );
};

/** Slate with UI SDK controls. Render inside `SlatePlayer`; pass the `<Video>` as children. */
export const SlateSkin = ({
  children,
  className,
  style,
  accent,
  fonts = true,
}: SlateSkinProps) => {
  const take = useTake();
  const { chapters, title } = useSlate((s) => ({
    chapters: s.chaptersCues,
    title: s.title,
  }));

  useEffect(() => {
    if (!fonts || document.getElementById(FONT_STYLESHEET_ID)) {
      return;
    }
    const link = document.createElement("link");
    link.id = FONT_STYLESHEET_ID;
    link.rel = "stylesheet";
    link.href = FONT_STYLESHEET_URL;
    document.head.append(link);
  }, [fonts]);

  return (
    <Container
      className={clsx("media-skin media-container media-video", className)}
      data-preset="video"
      data-theme="slate"
      style={
        accent
          ? ({ ...style, "--media-accent-color": accent } as CSSProperties)
          : style
      }
    >
      {children}

      <div aria-hidden="true" className="slate-card slate-card-open">
        <div className="slate-card-sticks">
          <span className="slate-stick slate-card-stick-top" />
          <span className="slate-stick slate-stick-base" />
        </div>
        <div className="slate-card-body">
          <div className="slate-card-cell slate-card-prod">
            <span className="slate-label">Prod.</span>
            <span className="slate-card-chalk slate-card-title">{title}</span>
          </div>
          <div className="slate-card-cell">
            <span className="slate-label">Roll</span>
            <span className="slate-card-chalk">A001</span>
          </div>
          <div className="slate-card-cell">
            <span className="slate-label">Scene</span>
            <span className="slate-card-chalk">01</span>
          </div>
          <div className="slate-card-cell">
            <span className="slate-label">Take</span>
            <span className="slate-card-chalk">{take}</span>
          </div>
          <div className="slate-card-foot">
            <span>Cam A</span>
            <span>24 fps</span>
            <span className="slate-card-cue">Press play to roll</span>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="slate-card slate-card-wrap">
        <div className="slate-card-body">
          <div className="slate-card-cell slate-card-prod">
            <span className="slate-label">That’s a</span>
            <span className="slate-card-chalk slate-card-wrap-title">Wrap!</span>
          </div>
          <div className="slate-card-cell">
            <span className="slate-label">Takes</span>
            <span className="slate-card-chalk">{take}</span>
          </div>
          <div className="slate-card-cell">
            <span className="slate-label">Running time</span>
            <SlateTimecode className="slate-card-code" type="duration" />
          </div>
          <div className="slate-card-foot">
            <span>Print it</span>
            <span className="slate-card-cue">Press play to go again</span>
          </div>
        </div>
      </div>

      <ErrorDialog />

      <CoreControlsRoot>
        <CoreControlsBackdrop className="video-controls-backdrop" />
        <div className="media-buffering-indicator-controls">
          <CoreBufferingIndicator className="media-buffering-indicator media-buffering-indicator-backdrop">
            <SpinnerIcon className="media-buffering-indicator-spinner-icon" />
          </CoreBufferingIndicator>
        </div>
        <CoreControlsContent className="video-controls-content">
          <CoreControlsGroup className="video-controls-top">
            <div aria-hidden="true" className="slate-tally">
              <span className="slate-tally-dot" />
              <span className="slate-tally-rec">Rec</span>
              <span className="slate-tally-stby">Stby</span>
            </div>
            <CoreTitle className="media-title" />
            <PipButton />
          </CoreControlsGroup>

          <div className="video-controls-buffering">
            <CoreControlsGroup className="video-controls-center">
              <CenterSeek seconds={-SEEK_STEP} />
              <PlayButton
                className="video-controls-center-button video-controls-center-play"
                iconClassName="media-button-icon-base video-controls-center-play-icon"
                tip={false}
              />
              <CenterSeek seconds={SEEK_STEP} />
            </CoreControlsGroup>
          </div>

          <div className="video-controls-bottom video-controls-video-bottom slate-board">
            <Clapper />
            <TimeSlider />
            <CoreControlsGroup className="video-controls-row">
              <CoreControlsGroup className="video-controls-group video-controls-start">
                <PlayButton className="slate-play" />
                <Volume />
                <div className="slate-cell slate-tc">
                  <span aria-hidden="true" className="slate-label">
                    TC
                  </span>
                  <span className="slate-tc-readout">
                    <SlateTimecode className="slate-timecode" />
                    <span aria-hidden="true" className="slate-tc-duration">
                      / <SlateTimecode type="duration" />
                    </span>
                  </span>
                </div>
                <div aria-hidden="true" className="slate-cell slate-take-cell">
                  <span className="slate-label">Take</span>
                  <span className="slate-chalk slate-take">{take}</span>
                </div>
                {chapters.length > 0 ? <SlateSceneCell /> : null}
                <SlateSpeedCell />
                <SlateSoundCell />
              </CoreControlsGroup>
              <CoreControlsGroup className="video-controls-group video-controls-end">
                <CaptionsButton />
                <SettingsMenu />
                <FullscreenButton />
              </CoreControlsGroup>
            </CoreControlsGroup>
          </div>
        </CoreControlsContent>
      </CoreControlsRoot>

      <CoreHotkey action="togglePaused" keys="Space" />
      <CoreHotkey action="togglePaused" keys="k" />
      <CoreHotkey action="toggleMuted" keys="m" />
      <CoreHotkey action="seekStep" keys="ArrowRight" value={5} />
      <CoreHotkey action="seekStep" keys="ArrowLeft" value={-5} />
      <CoreHotkey action="seekStep" keys="l" value={SEEK_STEP} />
      <CoreHotkey action="seekStep" keys="j" value={-SEEK_STEP} />
      <CoreHotkey action="volumeStep" keys="ArrowUp" value={0.05} />
      <CoreHotkey action="volumeStep" keys="ArrowDown" value={-0.05} />
      <CoreHotkey action="seekToPercent" keys="0-9" />
      <CoreHotkey action="speedUp" keys=">" />
      <CoreHotkey action="speedDown" keys="<" />
      <CoreHotkey action="toggleFullscreen" keys="f" />
      <CoreHotkey action="toggleSubtitles" keys="c" />
      <CoreHotkey action="togglePictureInPicture" keys="i" />
      <CoreGesture action="togglePaused" pointer="mouse" region="center" type="tap" />
      <CoreGesture action="toggleControls" pointer="touch" type="tap" />
      <CoreGesture action="seekStep" region="left" type="doubletap" value={-SEEK_STEP} />
      <CoreGesture action="toggleFullscreen" region="center" type="doubletap" />
      <CoreGesture action="seekStep" region="right" type="doubletap" value={SEEK_STEP} />
      <CoreStatusAnnouncer className="media-status-announcer" />
    </Container>
  );
};
