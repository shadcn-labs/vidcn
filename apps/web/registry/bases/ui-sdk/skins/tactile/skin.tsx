"use client";

/*
 * Tactile — Paper Key, UI SDK variant.
 * Copyright 2026 Dorin Stratan / Promopark Studio
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: the original HTML skin's markup rebuilt in React. Keys,
 * faders, tooltips and the settings menu are UI SDK behaviors driven by the
 * Video.js player store.
 */
import { Button } from "@ui-sdk/react/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import {
  Slider,
  SliderControl,
  SliderIndicator,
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
import { clsx } from "clsx";
import { useRef, useState } from "react";
import type { CSSProperties, ReactElement, ReactNode } from "react";

import { CoreHotkey, CoreStatusAnnouncer } from "../lib/core-behaviors";

import { attempt, flag, formatRate, formatTime } from "./format";
import {
  CaptionsIcon,
  CheckIcon,
  ChevronIcon,
  FullscreenEnterIcon,
  FullscreenExitIcon,
  PauseIcon,
  PlayIcon,
  PlayPauseIcon,
  RestartIcon,
  SettingsIcon,
  VolumeHighIcon,
  VolumeLowIcon,
  VolumeOffIcon,
} from "./icons";
import { useTactilePlayer } from "./player";
import "./styles/theme.css";
import "./styles/tactile.css";

export type TactileGlaze = "bone" | "graphite" | "stone";

export interface TactileSkinProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Material of the dock and keys. Defaults to `bone`. */
  glaze?: TactileGlaze;
}

const RATES = [0.5, 1, 1.25, 1.5, 2];
const SCRUB_INTERVAL = 150;
const TIP_DELAY = 500;

interface TipProps {
  label: ReactNode;
  shortcut?: string;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  className?: string;
  trigger: ReactElement;
  children: ReactNode;
}

/** A key with its engraved tooltip and keyboard shortcut. */
const Tip = ({
  label,
  shortcut,
  side = "top",
  align = "center",
  className,
  trigger,
  children,
}: TipProps) => {
  const container = useContainer();
  return (
    <Tooltip container={container} delay={TIP_DELAY} shortcut={shortcut}>
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent
        align={align}
        className={clsx("tactile-tip", className)}
        side={side}
        sideOffset={10}
      >
        <span>{label}</span>
        {shortcut ? <TooltipShortcut className="tactile-kbd" /> : null}
      </TooltipContent>
    </Tooltip>
  );
};

const useTransport = () => {
  const state = useTactilePlayer((s) => ({
    ended: s.ended,
    pause: s.pause,
    paused: s.paused,
    play: s.play,
    seek: s.seek,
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
  return { label, toggle };
};

const PlayIcons = () => (
  <>
    <PlayPauseIcon className="tactile-icon tactile-icon-play-morph" />
    <PlayIcon className="tactile-icon tactile-icon-play" />
    <PauseIcon className="tactile-icon tactile-icon-pause" />
    <RestartIcon className="tactile-icon tactile-icon-restart" />
  </>
);

const PlayKey = ({
  className,
  tipClassName,
  align,
}: {
  className: string;
  tipClassName: string;
  align: "start" | "center";
}) => {
  const transport = useTransport();
  return (
    <Tip
      align={align}
      className={tipClassName}
      label={transport.label}
      shortcut="k"
      trigger={
        <Button
          aria-label={transport.label}
          className={clsx("tactile-key tactile-key-play", className)}
          onClick={transport.toggle}
        />
      }
    >
      <PlayIcons />
    </Tip>
  );
};

const Times = ({ inline, separator }: { inline?: boolean; separator?: boolean }) => {
  const { currentTime, duration } = useTactilePlayer((s) => ({
    currentTime: s.currentTime,
    duration: s.duration,
  }));
  const known = Number.isFinite(duration) && duration > 0;
  return (
    <span
      className={clsx("tactile-pill-times", inline && "tactile-pill-times-inline")}
    >
      <span className="tactile-time-current">{formatTime(currentTime)}</span>
      {separator ? (
        <span aria-hidden="true" className="tactile-time-separator">
          /
        </span>
      ) : null}
      <span
        className="tactile-time-duration"
        data-unavailable={flag(!known)}
      >
        {known ? formatTime(duration) : "--:--"}
      </span>
    </span>
  );
};

const Leds = () => (
  <span aria-hidden="true" className="tactile-leds">
    <span />
    <span />
    <span />
  </span>
);

/** The display pill: state, rate, LEDs and times. */
const Status = () => {
  const rate = useTactilePlayer((s) => s.playbackRate);
  return (
    <span className="tactile-pill tactile-status">
      <span className="tactile-status-state">
        <span className="tactile-status-play">Play</span>
        <span className="tactile-status-paused">Paused</span>
        <span className="tactile-status-loading">Loading</span>
      </span>
      <span className="tactile-status-meta">
        <span className="tactile-status-rate">{formatRate(rate)}</span>
        <Leds />
      </span>
      <span aria-hidden="true" className="tactile-pill-sep" />
      <Times />
      <span aria-hidden="true" className="tactile-pill-dot" />
    </span>
  );
};

/** The seek fader, with its buffer band and hover preview. */
const SeekFader = () => {
  const { buffered, currentTime, duration, seek, streamType } =
    useTactilePlayer((s) => ({
      buffered: s.buffered,
      currentTime: s.currentTime,
      duration: s.duration,
      seek: s.seek,
      streamType: s.streamType,
    }));
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<number | null>(null);
  const lastScrub = useRef(0);
  const request = useRef(0);

  const seekable =
    streamType !== "live" && Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const playhead = seekable ? Math.min(currentTime, max) : 0;
  const value = held ?? playhead;
  const bufferedEnd =
    buffered.find(([start, end]) => start <= playhead && playhead <= end)?.[1] ??
    0;

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await attempt(() => seek(target));
    if (id === request.current) {
      setHeld(null);
    }
  };

  const onValueChange = (next: number, details: SliderValueChangeDetails) => {
    setHeld(next);
    const now = performance.now();
    if (details.reason === "drag" && now - lastScrub.current >= SCRUB_INTERVAL) {
      lastScrub.current = now;
      attempt(() => seek(next));
    }
  };

  return (
    <div className="tactile-seek-wrap">
      <span className="tactile-seek-times">
        <Times />
      </span>
      <Slider<number>
        className="tactile-fader tactile-seek"
        data-pointing={flag(pointer !== null)}
        disabled={!seekable}
        format={(seconds) => `${formatTime(seconds)} of ${formatTime(duration)}`}
        largeStep={10}
        max={max}
        min={0}
        onValueChange={onValueChange}
        onValueCommit={seekTo}
        step={1}
        thumbAlignment="edge"
        value={value}
      >
        <SliderControl
          className="tactile-fader-control"
          onPointerLeave={() => setPointer(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = (event.clientX - rect.left) / rect.width;
            setPointer(Math.min(1, Math.max(0, ratio)));
          }}
        >
          <SliderTrack className="tactile-fader-track">
            <span
              className="tactile-fader-buffer"
              style={{ width: `${(bufferedEnd / max) * 100}%` }}
            />
            <SliderIndicator className="tactile-fader-fill" />
          </SliderTrack>
          <span
            aria-hidden="true"
            className="tactile-seek-mark"
            style={{ insetInlineStart: `${(pointer ?? 0) * 100}%` }}
          />
          <SliderThumb aria-label="Seek" className="tactile-fader-cap" />
          {pointer !== null && seekable ? (
            <span
              className="tactile-preview"
              style={{ insetInlineStart: `${pointer * 100}%` }}
            >
              <span className="tactile-pill tactile-preview-time">
                {formatTime(pointer * duration)}
              </span>
            </span>
          ) : null}
        </SliderControl>
      </Slider>
    </div>
  );
};

const VolumeKeys = () => {
  const { muted, setMuted, setVolume, volume, volumeAvailability } =
    useTactilePlayer((s) => ({
      muted: s.muted,
      setMuted: s.setMuted,
      setVolume: s.setVolume,
      volume: s.volume,
      volumeAvailability: s.volumeAvailability,
    }));
  const level = muted ? 0 : volume;
  let volumeLevel = "high";
  if (level === 0) {
    volumeLevel = "off";
  } else if (level < 0.5) {
    volumeLevel = "low";
  }
  const label = muted ? "Unmute" : "Mute";

  return (
    <>
      <Tip
        label={label}
        shortcut="m"
        trigger={
          <Toggle
            aria-label={label}
            className="tactile-key tactile-key-mute"
            data-volume-level={volumeLevel}
            onPressedChange={(pressed) => {
              setMuted(pressed);
              if (!pressed && volume === 0) {
                setVolume(0.5);
              }
            }}
            pressed={muted || volume === 0}
          />
        }
      >
        <VolumeHighIcon className="tactile-icon tactile-icon-volume-high" />
        <VolumeLowIcon className="tactile-icon tactile-icon-volume-low" />
        <VolumeOffIcon className="tactile-icon tactile-icon-volume-off" />
      </Tip>
      {volumeAvailability === "available" ? (
        <div className="tactile-volume-wrap">
          <Slider<number>
            className="tactile-fader tactile-volume"
            format={(v) => `${Math.round(v * 100)}%`}
            max={1}
            min={0}
            onValueChange={(next) => {
              setVolume(next);
              if (muted && next > 0) {
                setMuted(false);
              }
            }}
            step={0.05}
            thumbAlignment="edge"
            value={level}
          >
            <SliderControl className="tactile-fader-control">
              <SliderTrack className="tactile-fader-track">
                <SliderIndicator className="tactile-fader-fill" />
              </SliderTrack>
              <SliderThumb aria-label="Volume" className="tactile-fader-cap" />
            </SliderControl>
          </Slider>
        </div>
      ) : null}
    </>
  );
};

const CaptionsKey = () => {
  const { showing, toggle, tracks } = useTactilePlayer((s) => ({
    showing: s.subtitlesShowing,
    toggle: s.toggleSubtitles,
    tracks: s.textTrackList,
  }));
  const available = tracks.some(
    (track) => track.kind === "captions" || track.kind === "subtitles"
  );
  const label = showing ? "Captions off" : "Captions";
  return (
    <Tip
      label={available ? label : "No captions"}
      shortcut={available ? "c" : undefined}
      trigger={
        <Toggle
          aria-label={label}
          className="tactile-key tactile-key-cc"
          disabled={!available}
          focusableWhenDisabled
          onPressedChange={(pressed) => toggle(pressed)}
          pressed={showing}
        />
      }
    >
      <CaptionsIcon className="tactile-icon" />
    </Tip>
  );
};

type Page = "root" | "speed" | "captions" | "quality";

/** Settings: Speed, Captions and Quality pages. */
const SettingsMenu = ({ corner }: { corner?: boolean }) => {
  const container = useContainer();
  const [page, setPage] = useState<Page>("root");
  const [direction, setDirection] = useState<"forward" | "back" | "none">(
    "none"
  );
  const state = useTactilePlayer((s) => ({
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
  const go = (next: Page, way: "forward" | "back") => {
    setDirection(way);
    setPage(next);
  };

  const row = (label: string, hint: string, next: Page, name: string) => (
    <MenuItem
      className="tactile-row"
      closeOnSelect={false}
      data-row={name}
      label={label}
      onSelect={() => go(next, "forward")}
    >
      <span className="tactile-row-label">{label}</span>
      <span className="tactile-row-hint">
        <span className="tactile-row-hint-label">{hint}</span>
        <ChevronIcon className="tactile-chevron" />
      </span>
    </MenuItem>
  );

  const back = (label: string) => (
    <>
      <MenuItem
        className="tactile-row tactile-row-back"
        closeOnSelect={false}
        label={`Back to settings`}
        onSelect={() => go("root", "back")}
      >
        <ChevronIcon className="tactile-chevron tactile-chevron-back" />
        <span className="tactile-row-label">{label}</span>
      </MenuItem>
      <MenuSeparator className="tactile-menu-sep" />
    </>
  );

  const indicator = (
    <MenuItemIndicator className="tactile-row-indicator" keepMounted>
      <CheckIcon className="tactile-check" />
    </MenuItemIndicator>
  );

  return (
    <Menu
      container={container}
      onOpenChange={(open) => {
        if (open) {
          setDirection("none");
          setPage("root");
        }
      }}
    >
      <Tip
        align={corner ? "end" : "center"}
        className={corner ? "tactile-tip-end tactile-tip-corner" : undefined}
        label="Settings"
        side={corner ? "bottom" : "top"}
        trigger={
          <MenuTrigger
            aria-label="Settings"
            className={clsx(
              "tactile-key tactile-key-settings",
              corner && "tactile-settings-corner"
            )}
          />
        }
      >
        <SettingsIcon className="tactile-icon" />
      </Tip>
      <MenuContent
        align="end"
        className={clsx("tactile-menu", corner && "tactile-menu-down")}
        side={corner ? "bottom" : "top"}
        sideOffset={12}
      >
        <div className="tactile-menu-content">
          <div className="tactile-menu-page" data-direction={direction} key={page}>
            {page === "root" ? (
              <>
                {row("Speed", formatRate(state.rate), "speed", "speed")}
                {row("Captions", showing?.label || "Off", "captions", "captions")}
                {state.renditions.length > 0
                  ? row(
                      "Quality",
                      state.activeRendition
                        ? `${state.activeRendition.height}p`
                        : "Auto",
                      "quality",
                      "quality"
                    )
                  : null}
              </>
            ) : null}
            {page === "speed" ? (
              <>
                {back("Speed")}
                <MenuRadioGroup
                  className="tactile-radio-group"
                  onValueChange={(value) => state.setRate(Number(value))}
                  value={String(state.rate)}
                >
                  {RATES.map((rate) => (
                    <MenuRadioItem
                      className="tactile-row"
                      key={rate}
                      label={formatRate(rate)}
                      value={String(rate)}
                    >
                      <span className="tactile-row-label tactile-row-mono">
                        {formatRate(rate)}
                      </span>
                      {indicator}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </>
            ) : null}
            {page === "captions" ? (
              <>
                {back("Captions")}
                <MenuRadioGroup
                  className="tactile-radio-group"
                  onValueChange={(value) =>
                    state.selectTrack(value === "off" ? null : value)
                  }
                  value={showing?.id ?? "off"}
                >
                  {[{ id: "off", label: "Off" }, ...captions].map((track) => (
                    <MenuRadioItem
                      className="tactile-row"
                      key={track.id}
                      label={track.label || track.id}
                      value={track.id}
                    >
                      <span className="tactile-row-label">
                        {track.label || track.id}
                      </span>
                      {indicator}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </>
            ) : null}
            {page === "quality" ? (
              <>
                {back("Quality")}
                <MenuRadioGroup
                  className="tactile-radio-group"
                  onValueChange={(value) => state.selectRendition(value)}
                  value={state.activeRendition?.id ?? ""}
                >
                  {state.renditions.map((rendition) => (
                    <MenuRadioItem
                      className="tactile-row"
                      key={rendition.id}
                      label={`${rendition.height}p`}
                      value={rendition.id}
                    >
                      <span className="tactile-row-label">
                        {rendition.height}p
                      </span>
                      {indicator}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </>
            ) : null}
          </div>
        </div>
      </MenuContent>
    </Menu>
  );
};

const FullscreenKey = () => {
  const fs = useTactilePlayer((s) => ({
    active: s.isFullscreen,
    availability: s.fullscreenAvailability,
    enter: s.requestFullscreen,
    exit: s.exitFullscreen,
  }));
  const label = fs.active ? "Exit fullscreen" : "Fullscreen";
  return (
    <Tip
      align="end"
      className="tactile-tip-end"
      label={label}
      shortcut="f"
      trigger={
        <Toggle
          aria-label={label}
          className="tactile-key tactile-key-fullscreen"
          disabled={fs.availability !== "available"}
          onPressedChange={() => attempt(fs.active ? fs.exit : fs.enter)}
          pressed={fs.active}
        />
      }
    >
      <FullscreenEnterIcon className="tactile-icon tactile-icon-fs-enter" />
      <FullscreenExitIcon className="tactile-icon tactile-icon-fs-exit" />
    </Tip>
  );
};

const ErrorDialog = () => {
  const { dismiss, error, play } = useTactilePlayer((s) => ({
    dismiss: s.dismissError,
    error: s.error,
    play: s.play,
  }));
  if (!error) {
    return null;
  }
  return (
    <>
      <div className="tactile-dialog-backdrop" />
      <div
        aria-describedby="tactile-error-text"
        aria-labelledby="tactile-error-title"
        className="tactile-dialog"
        role="alertdialog"
      >
        <p
          className="tactile-pill tactile-pill-sm tactile-dialog-title"
          id="tactile-error-title"
        >
          <span className="tactile-pill-label">No signal</span>
          <span aria-hidden="true" className="tactile-led-on" />
        </p>
        <p className="tactile-dialog-description" id="tactile-error-text">
          This video can’t be played right now.
        </p>
        <Button
          className="tactile-key tactile-key-wide tactile-dialog-close"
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

/** Tactile — Paper Key with UI SDK controls. Render inside `TactilePlayer`; pass the `<Video>` as children. */
export const TactileSkin = ({
  children,
  className,
  style,
  glaze = "bone",
}: TactileSkinProps) => {
  const [input, setInput] = useState<"pointer" | "keyboard">("keyboard");
  const state = useTactilePlayer((s) => ({
    ended: s.ended,
    fullscreen: s.isFullscreen,
    paused: s.paused,
    started: s.started,
    userActive: s.userActive,
    waiting: s.waiting,
  }));

  return (
    <Container
      className={clsx("tactile-skin", className)}
      data-buffering={flag(state.started && state.waiting)}
      data-ended={flag(state.ended)}
      data-fullscreen={flag(state.fullscreen)}
      data-glaze={glaze === "bone" ? undefined : glaze}
      data-input={input}
      data-paused={flag(state.paused)}
      data-started={flag(state.started)}
      data-user-active={flag(state.userActive)}
      onKeyDownCapture={() => setInput("keyboard")}
      onPointerDownCapture={() => setInput("pointer")}
      style={style}
    >
      {children}
      <ErrorDialog />
      <div className="tactile-buffering-group">
        <div className="tactile-buffering">
          <span className="tactile-pill tactile-pill-sm tactile-loading-pill">
            <span className="tactile-pill-label">Loading</span>
            <Leds />
          </span>
        </div>
      </div>
      <div className="tactile-controls">
        <div className="tactile-center">
          <PlayKey
            align="center"
            className="tactile-center-play"
            tipClassName="tactile-tip-center"
          />
          <span className="tactile-pill tactile-pill-sm tactile-status-end">
            <span className="tactile-pill-label">End</span>
            <Times inline separator />
          </span>
        </div>
        <span className="tactile-pill tactile-pill-sm tactile-status-idle">
          <span className="tactile-status-state">
            <span className="tactile-status-play">Play</span>
            <span className="tactile-status-paused">Paused</span>
          </span>
          <Times inline separator />
        </span>
        <div className="tactile-dock" role="toolbar" aria-label="Player controls">
          <PlayKey
            align="start"
            className="tactile-dock-play"
            tipClassName="tactile-tip-play"
          />
          <Status />
          <SeekFader />
          <VolumeKeys />
          <CaptionsKey />
          <SettingsMenu />
          <FullscreenKey />
        </div>
        <SettingsMenu corner />
      </div>
      <CoreHotkey action="togglePaused" keys="Space" />
      <CoreHotkey action="togglePaused" keys="k" />
      <CoreHotkey action="toggleMuted" keys="m" />
      <CoreHotkey action="toggleFullscreen" keys="f" />
      <CoreHotkey action="toggleSubtitles" keys="c" />
      <CoreHotkey action="seekStep" keys="ArrowLeft" value={-5} />
      <CoreHotkey action="seekStep" keys="ArrowRight" value={5} />
      <CoreHotkey action="volumeStep" keys="ArrowUp" value={0.05} />
      <CoreHotkey action="volumeStep" keys="ArrowDown" value={-0.05} />
      <CoreStatusAnnouncer className="tactile-sr-only" />
    </Container>
  );
};
