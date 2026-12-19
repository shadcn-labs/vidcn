"use client";

/*
 * Plate: a Video.js skin drawn like the diagram plates on quickflow.dev. UI SDK variant.
 * Copyright 2026 Alexandru Trofaniuc / Quick Flow
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: the original HTML markup rebuilt in React. The chapter index is a
 * UI SDK listbox, the ruler and volume are UI SDK sliders, and the keys, menus and
 * tooltips are UI SDK behaviors driven by the Video.js player store.
 */
import { Button } from "@ui-sdk/react/button";
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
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
  Container,
  I18nProvider,
  isMediaTextTrackCapable,
  useContainer,
  useMedia,
} from "@videojs/react";
import { useTranslator } from "@videojs/react/i18n";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import {
  CoreBufferingIndicator,
  CoreHotkey,
  CoreStatusAnnouncer,
  CoreTitle,
} from "../lib/core-behaviors";

import "./i18n";
import { usePlate } from "./player";
import { PlateIcon } from "./icons";
import { Tip, activeIndex, formatTime, pad, usePlateText } from "./shared";
import "./skin.css";

export type PlateTheme = "night" | "blueprint" | "signal" | "auto";
export type PlateLocale = "en" | "de" | "fr" | "es" | "ro" | "ru" | "ar";

export interface PlateSkinProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** The plate's colours. Defaults to `night`. */
  theme?: PlateTheme;
  /** The language of every label. Defaults to the nearest `lang` attribute. */
  locale?: PlateLocale;
  /** The plate's number in the head. */
  number?: string;
}

const SEEK_STEP = 10;
const SCRUB_INTERVAL = 150;
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
// Keeps the preview's detail inside the ruler while its leader points at the pointer.
const PREVIEW_HALF_WIDTH = 90;

const flag = (on: boolean) => (on ? "" : undefined);

const attempt = async (request: () => Promise<unknown> | undefined) => {
  try {
    await request();
  } catch {
    // Blocked autoplay, a superseded seek, or a refused fullscreen: nothing to undo.
  }
};

const useStatus = () =>
  usePlate((s) => {
    if (s.error) {
      return "error";
    }
    if (s.ended) {
      return "ended";
    }
    if (s.started && s.waiting) {
      return "loading";
    }
    if (!s.started) {
      return "ready";
    }
    return s.paused ? "paused" : "playing";
  });

/** Loads the chapters track's cues even when the media leaves it disabled. */
const useChapterCues = () => {
  const media = useMedia();
  const { cues, tracks } = usePlate((s) => ({
    cues: s.chaptersCues,
    tracks: s.textTrackList,
  }));
  const track = tracks.find((item) => item.kind === "chapters");

  useEffect(() => {
    if (!track || track.mode !== "disabled" || !isMediaTextTrackCapable(media)) {
      return;
    }
    for (const native of media.textTracks) {
      if (native.kind === "chapters" && native.mode === "disabled") {
        native.mode = "hidden";
      }
    }
  }, [media, track]);

  return cues;
};

/** The index: every chapter, the playing one marked; choosing one seeks to it. */
const ChapterIndex = ({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) => {
  const text = usePlateText();
  const cues = useChapterCues();
  const { currentTime, seek } = usePlate((s) => ({
    currentTime: s.currentTime,
    seek: s.seek,
  }));
  const active = activeIndex(cues, currentTime);

  return (
    <nav className="pl-index" data-open={flag(open)} data-tight={flag(cues.length > 5)}>
      <span className="pl-label pl-index-label">{text("index")}</span>
      <Button className="pl-btn pl-index-close" onClick={onClose}>
        <span aria-hidden="true">×</span>
        <span className="pl-visually-hidden">{text("close")}</span>
      </Button>
      <div className="pl-chapters" hidden={cues.length === 0}>
        <Listbox
          activation="manual"
          aria-label={text("index")}
          className="pl-chapter-list"
          deselectable
          onValueChange={(id) => {
            const cue = cues.find((item) => item.id === id) ?? cues[active];
            if (cue) {
              attempt(() => seek(cue.startTime));
            }
          }}
          value={cues[active]?.id ?? null}
        >
          {cues.map((cue, index) => (
            <ListboxItem
              aria-current={index === active ? "true" : undefined}
              className="pl-chapter"
              data-active={flag(index === active)}
              key={cue.id}
              label={cue.text}
              value={cue.id}
            >
              <span className="pl-chapter-num">{pad(index + 1)}</span>
              <span className="pl-chapter-title">{cue.text}</span>
            </ListboxItem>
          ))}
        </Listbox>
      </div>
    </nav>
  );
};

/** The ruler: a slider with one band per chapter, a tick per chapter, and a detail preview. */
const Ruler = () => {
  const cues = useChapterCues();
  const { buffered, currentTime, duration, seek, streamType } = usePlate(
    (s) => ({
      buffered: s.buffered,
      currentTime: s.currentTime,
      duration: s.duration,
      seek: s.seek,
      streamType: s.streamType,
    })
  );
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; width: number } | null>(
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
  const bands =
    seekable && cues.length > 0
      ? cues.map((cue) => ({ end: Math.min(cue.endTime, max), start: cue.startTime }))
      : [{ end: max, start: 0 }];
  const active = activeIndex(cues, value);
  const pointerTime = pointer ? (pointer.x / pointer.width) * max : 0;
  const pointerChapter = pointer ? cues[activeIndex(cues, pointerTime)] : undefined;
  const detailX = pointer
    ? Math.min(
        Math.max(pointer.x, PREVIEW_HALF_WIDTH),
        Math.max(PREVIEW_HALF_WIDTH, pointer.width - PREVIEW_HALF_WIDTH)
      )
    : 0;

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
    <div className="pl-ruler">
      <Slider<number>
        className="pl-time-slider"
        data-pointing={flag(pointer !== null)}
        disabled={!seekable}
        format={(seconds) => `${formatTime(seconds)} / ${formatTime(duration)}`}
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
            "--pl-leader-x": `${pointer ? pointer.x - detailX : 0}px`,
            "--pl-preview-x": `${detailX}px`,
          } as CSSProperties
        }
        thumbAlignment="edge"
        value={value}
      >
        <SliderControl
          className="pl-time-slider-control"
          onPointerLeave={() => setPointer(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setPointer({
              width: rect.width,
              x: Math.min(rect.width, Math.max(0, event.clientX - rect.left)),
            });
          }}
        >
          <span aria-hidden="true" className="pl-ruler-marks">
            {seekable
              ? cues.map((cue, index) => (
                  <span
                    className="pl-ruler-mark"
                    data-active={flag(index === active)}
                    key={cue.id}
                    style={{ "--pl-at": percent(cue.startTime) } as CSSProperties}
                  >
                    {pad(index + 1)}
                  </span>
                ))
              : null}
          </span>
          <div className="pl-time-slider-chapters">
            {bands.map((band) => (
              <div
                className="pl-time-slider-chapter"
                key={band.start}
                style={
                  {
                    "--media-slider-chapter-end": percent(band.end),
                    "--media-slider-chapter-start": percent(band.start),
                  } as CSSProperties
                }
              >
                <SliderTrack className="pl-time-slider-track">
                  <div className="pl-time-slider-buffer" />
                  <div className="pl-time-slider-fill" />
                </SliderTrack>
              </div>
            ))}
          </div>
          <SliderThumb aria-label="Seek" className="pl-time-slider-thumb" />
          {pointer && seekable ? (
            <div className="pl-time-slider-preview">
              <div className="pl-time-slider-preview-label">
                <span className="pl-time-slider-value">
                  {formatTime(pointerTime)}
                </span>
                <span className="pl-time-slider-chapter-title">
                  {pointerChapter?.text ?? ""}
                </span>
              </div>
            </div>
          ) : null}
        </SliderControl>
      </Slider>
    </div>
  );
};

const PlayKey = () => {
  const translate = useTranslator();
  const state = usePlate((s) => ({
    ended: s.ended,
    pause: s.pause,
    paused: s.paused,
    play: s.play,
    seek: s.seek,
  }));
  let label = state.paused
    ? translate("buttons.play", { default: "Play" })
    : translate("buttons.pause", { default: "Pause" });
  if (state.ended) {
    label = translate("buttons.replay", { default: "Replay" });
  }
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
  return (
    <Tip
      label={label}
      shortcut="k"
      trigger={
        <Button
          aria-label={label}
          className="pl-btn pl-btn-play"
          data-ended={flag(state.ended)}
          data-paused={flag(state.paused)}
          onClick={toggle}
        />
      }
    >
      <span aria-hidden="true" className="pl-btn-glyph">
        <PlateIcon className="pl-icon pl-play-play" name="play" />
        <PlateIcon className="pl-icon pl-play-pause" name="pause" />
        <PlateIcon className="pl-icon pl-play-restart" name="restart" />
      </span>
      <span aria-hidden="true" className="pl-btn-text">
        <span className="pl-play-play">{translate("buttons.play", { default: "Play" })}</span>
        <span className="pl-play-pause">{translate("buttons.pause", { default: "Pause" })}</span>
        <span className="pl-play-restart">
          {translate("buttons.replay", { default: "Replay" })}
        </span>
      </span>
    </Tip>
  );
};

const SeekKey = ({ seconds }: { seconds: number }) => {
  const translate = useTranslator();
  const { currentTime, duration, seek } = usePlate((s) => ({
    currentTime: s.currentTime,
    duration: s.duration,
    seek: s.seek,
  }));
  const back = seconds < 0;
  const label = translate(back ? "seek.backward" : "seek.forward", {
    default: back ? "−{seconds} seconds" : "+{seconds} seconds",
    seconds: Math.abs(seconds),
  });
  const target = Math.min(
    Number.isFinite(duration) ? duration : Number.POSITIVE_INFINITY,
    Math.max(0, currentTime + seconds)
  );
  return (
    <Tip
      label={label}
      shortcut={back ? "j" : "l"}
      trigger={
        <Button
          aria-label={label}
          className="pl-btn pl-btn-seek"
          onClick={() => attempt(() => seek(target))}
        />
      }
    >
      <span aria-hidden="true" className="pl-btn-text">
        <bdi dir="ltr">{back ? `−${-seconds}` : `+${seconds}`}</bdi>
      </span>
    </Tip>
  );
};

const VolumeKeys = () => {
  const translate = useTranslator();
  const { muted, setMuted, setVolume, volume, volumeAvailability } = usePlate(
    (s) => ({
      muted: s.muted,
      setMuted: s.setMuted,
      setVolume: s.setVolume,
      volume: s.volume,
      volumeAvailability: s.volumeAvailability,
    })
  );
  const level = muted ? 0 : volume;
  const label =
    level === 0
      ? translate("buttons.unmute", { default: "Unmute" })
      : translate("buttons.mute", { default: "Mute" });
  return (
    <div className="pl-volume">
      <Tip
        label={label}
        shortcut="m"
        trigger={
          <Toggle
            aria-label={label}
            className="pl-btn pl-btn-mute"
            data-muted={flag(level === 0)}
            onPressedChange={(pressed) => {
              setMuted(pressed);
              if (!pressed && volume === 0) {
                setVolume(0.5);
              }
            }}
            pressed={level === 0}
          />
        }
      >
        <span aria-hidden="true" className="pl-btn-glyph pl-only-narrow">
          <PlateIcon className="pl-icon pl-mute-on" name="volume" />
          <PlateIcon className="pl-icon pl-mute-off" name="muted" />
        </span>
        <span aria-hidden="true" className="pl-btn-text">
          <span className="pl-mute-on">{translate("buttons.mute", { default: "Mute" })}</span>
          <span className="pl-mute-off">
            {translate("buttons.unmute", { default: "Unmute" })}
          </span>
        </span>
      </Tip>
      {volumeAvailability === "available" ? (
        <Slider<number>
          className="pl-volume-slider"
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
          <SliderControl className="pl-volume-control">
            <SliderTrack className="pl-volume-track">
              <SliderIndicator className="pl-volume-fill" />
            </SliderTrack>
            <SliderThumb aria-label="Volume" className="pl-volume-thumb" />
          </SliderControl>
        </Slider>
      ) : null}
    </div>
  );
};

interface Choice {
  value: string;
  label: string;
}

/** One setting a menu offers: its options, the current value and how to change it. */
interface ChoiceSet {
  available: boolean;
  onChange: (value: string) => void;
  options: Choice[];
  value: string;
  valueLabel: string;
}

/** The settings each menu offers: speed, quality and captions, from the player store. */
const useChoices = (): Record<"captions" | "quality" | "speed", ChoiceSet> => {
  const state = usePlate((s) => ({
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
  const rateLabel = (rate: number) => `${rate}×`;

  return {
    captions: {
      available: captions.length > 0,
      onChange: (value: string) => state.selectTrack(value === "off" ? null : value),
      options: [
        { label: "Off", value: "off" },
        ...captions.map((track) => ({ label: track.label || track.id, value: track.id })),
      ],
      value: showing?.id ?? "off",
      valueLabel: showing?.label || "Off",
    },
    quality: {
      available: state.renditions.length > 1,
      onChange: state.selectRendition,
      options: state.renditions.map((rendition) => ({
        label: `${rendition.height}p`,
        value: rendition.id,
      })),
      value: state.activeRendition?.id ?? "",
      valueLabel: state.activeRendition ? `${state.activeRendition.height}p` : "Auto",
    },
    speed: {
      available: true,
      onChange: (value: string) => state.setRate(Number(value)),
      options: RATES.map((rate) => ({ label: rateLabel(rate), value: String(rate) })),
      value: String(state.rate),
      valueLabel: rateLabel(state.rate),
    },
  };
};

const RadioItems = ({
  options,
  value,
  onChange,
}: {
  options: Choice[];
  value: string;
  onChange: (value: string) => void;
}) => (
  <MenuRadioGroup className="pl-menu-group" onValueChange={onChange} value={value}>
    {options.map((option) => (
      <MenuRadioItem
        className="pl-menu-item"
        key={option.value}
        label={option.label}
        value={option.value}
      >
        <span>{option.label}</span>
      </MenuRadioItem>
    ))}
  </MenuRadioGroup>
);

/** A key that opens a menu of choices, showing the current one. */
const ChoiceMenu = ({
  className,
  menuClassName,
  label,
  glyph,
  choice,
}: {
  className: string;
  menuClassName: string;
  label: string;
  glyph?: ReactNode;
  choice: ChoiceSet;
}) => {
  const container = useContainer();
  return (
    <Menu container={container}>
      <MenuTrigger aria-label={`${label}, ${choice.valueLabel}`} className={className}>
        {glyph}
        <span className="pl-btn-text">
          <span>
            {label} <span className="pl-btn-value">{choice.valueLabel}</span>
          </span>
        </span>
      </MenuTrigger>
      <MenuContent align="end" className={clsx("pl-menu", menuClassName)} side="top" sideOffset={8}>
        <div className="pl-menu-content">
          <RadioItems
            onChange={choice.onChange}
            options={choice.options}
            value={choice.value}
          />
        </div>
      </MenuContent>
    </Menu>
  );
};

/** Narrow players: one More menu with a page per setting. */
const MoreMenu = () => {
  const container = useContainer();
  const text = usePlateText();
  const translate = useTranslator();
  const choices = useChoices();
  const pages = [
    { choice: choices.speed, key: "speed", label: translate("menu.speed", { default: "Speed" }) },
    { choice: choices.quality, key: "quality", label: translate("menu.quality", { default: "Quality" }) },
    { choice: choices.captions, key: "captions", label: translate("menu.captions", { default: "Captions" }) },
  ].filter((page) => page.choice.available);

  return (
    <div
      className="pl-overflow"
      data-quality={flag(choices.quality.available)}
    >
      <Menu container={container}>
        <MenuTrigger aria-label={text("more")} className="pl-btn pl-btn-more pl-only-narrow">
          <span aria-hidden="true" className="pl-btn-glyph">
            <PlateIcon className="pl-icon" name="more" />
          </span>
        </MenuTrigger>
        <MenuContent align="end" className="pl-menu pl-more" side="top" sideOffset={8}>
          <div className="pl-menu-content">
            {pages.map((page) => (
              <MenuSub key={page.key}>
                <MenuSubTrigger className="pl-menu-item pl-menu-page" data-page={page.key}>
                  <span>{page.label}</span>
                  <span className="pl-menu-hint">
                    <span className="pl-btn-value">{page.choice.valueLabel}</span>
                    <span aria-hidden="true" className="pl-menu-chevron">
                      ›
                    </span>
                  </span>
                </MenuSubTrigger>
                <MenuSubContent className="pl-menu pl-more">
                  <div className="pl-menu-content">
                    <RadioItems
                      onChange={page.choice.onChange}
                      options={page.choice.options}
                      value={page.choice.value}
                    />
                  </div>
                </MenuSubContent>
              </MenuSub>
            ))}
          </div>
        </MenuContent>
      </Menu>
    </div>
  );
};

const PipKey = () => {
  const pip = usePlate((s) => ({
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
      shortcut="p"
      trigger={
        <Toggle
          aria-label={label}
          className="pl-btn pl-btn-pip"
          data-pip={flag(pip.active)}
          disabled={pip.availability !== "available"}
          onPressedChange={() => attempt(pip.active ? pip.exit : pip.enter)}
          pressed={pip.active}
        />
      }
    >
      <span aria-hidden="true" className="pl-btn-glyph">
        <PlateIcon className="pl-icon" name="pip" />
      </span>
    </Tip>
  );
};

const FullscreenKey = () => {
  const translate = useTranslator();
  const text = usePlateText();
  const fs = usePlate((s) => ({
    active: s.isFullscreen,
    availability: s.fullscreenAvailability,
    enter: s.requestFullscreen,
    exit: s.exitFullscreen,
  }));
  const enterLabel = translate("status.fullscreen", { default: "Fullscreen" });
  const label = fs.active ? text("exit") : enterLabel;
  return (
    <Tip
      label={label}
      shortcut="f"
      trigger={
        <Toggle
          aria-label={label}
          className="pl-btn pl-btn-full"
          data-fullscreen={flag(fs.active)}
          disabled={fs.availability !== "available"}
          onPressedChange={() => attempt(fs.active ? fs.exit : fs.enter)}
          pressed={fs.active}
        />
      }
    >
      <span aria-hidden="true" className="pl-btn-glyph pl-only-narrow">
        <PlateIcon className="pl-icon pl-full-enter" name="expand" />
        <PlateIcon className="pl-icon pl-full-exit" name="collapse" />
      </span>
      <span aria-hidden="true" className="pl-btn-text">
        <span className="pl-full-enter">{enterLabel}</span>
        <span className="pl-full-exit">{text("exit")}</span>
      </span>
    </Tip>
  );
};

const Foot = ({
  indexOpen,
  onIndexToggle,
}: {
  indexOpen: boolean;
  onIndexToggle: () => void;
}) => {
  const translate = useTranslator();
  const text = usePlateText();
  const choices = useChoices();
  const { currentTime, duration } = usePlate((s) => ({
    currentTime: s.currentTime,
    duration: s.duration,
  }));
  return (
    <div className="pl-foot">
      <span className="pl-time">
        <span className="pl-time-current">{formatTime(currentTime)}</span>
        <span className="pl-time-sep">/</span>
        <span
          className="pl-time-duration"
          data-unavailable={flag(!Number.isFinite(duration))}
        >
          {formatTime(duration)}
        </span>
      </span>
      <div className="pl-controls">
        <PlayKey />
        <SeekKey seconds={-SEEK_STEP} />
        <SeekKey seconds={SEEK_STEP} />
        <span aria-hidden="true" className="pl-sep" />
        <VolumeKeys />
        <span aria-hidden="true" className="pl-sep" />
        {choices.quality.available ? (
          <ChoiceMenu
            choice={choices.quality}
            className="pl-btn pl-btn-quality"
            glyph={
              <span aria-hidden="true" className="pl-btn-glyph pl-quality-glyph">
                <PlateIcon className="pl-icon" name="quality" />
              </span>
            }
            label={translate("menu.quality", { default: "Quality" })}
            menuClassName="pl-quality-menu"
          />
        ) : null}
        <ChoiceMenu
          choice={choices.speed}
          className="pl-btn pl-btn-rate"
          label={translate("menu.speed", { default: "Speed" })}
          menuClassName="pl-rate-menu"
        />
        {choices.captions.available ? (
          <ChoiceMenu
            choice={choices.captions}
            className={clsx("pl-btn pl-btn-captions")}
            glyph={
              <span aria-hidden="true" className="pl-btn-glyph pl-captions-glyph">
                <PlateIcon className="pl-icon" name="cc" />
              </span>
            }
            label={translate("menu.captions", { default: "Captions" })}
            menuClassName="pl-btn-captions-menu"
          />
        ) : null}
        <Button
          aria-expanded={indexOpen}
          className="pl-btn pl-btn-index"
          onClick={onIndexToggle}
        >
          {text("index")}
        </Button>
        <PipKey />
        <FullscreenKey />
        <MoreMenu />
      </div>
    </div>
  );
};

const ErrorDialog = () => {
  const text = usePlateText();
  const { dismiss, error, play } = usePlate((s) => ({
    dismiss: s.dismissError,
    error: s.error,
    play: s.play,
  }));
  return (
    <>
      <div className="pl-dialog-backdrop" data-open={flag(Boolean(error))} />
      <div
        aria-hidden={error ? undefined : true}
        aria-label={text("error")}
        className="pl-dialog"
        data-open={flag(Boolean(error))}
        role="alertdialog"
      >
        <p className="pl-dialog-title">{text("error")}</p>
        <p className="pl-dialog-description">{text("errorHint")}</p>
        {error ? (
          <Button
            className="pl-btn pl-dialog-close"
            onClick={() => {
              dismiss();
              attempt(play);
            }}
          >
            {text("close")}
          </Button>
        ) : null}
      </div>
    </>
  );
};

const PlateFrame = ({
  children,
  number,
}: {
  children: ReactNode;
  number?: string;
}) => {
  const text = usePlateText();
  const [indexOpen, setIndexOpen] = useState(false);
  return (
    <div className="pl-plate">
      <div className="pl-head">
        <span className="pl-tag">
          <span aria-hidden="true">
            {text("plate")} <span className="pl-plate-number">{number}</span>{" "}
            <span className="pl-dot">·</span>{" "}
          </span>
          <CoreTitle className="pl-media-title" />
        </span>
        <span aria-hidden="true" className="pl-status">
          {text("status")} <span className="pl-status-word" />
        </span>
      </div>
      <div className="pl-body">
        <div className="pl-stage">
          {children}
          <span aria-hidden="true" className="pl-mark pl-mark-tl" />
          <span aria-hidden="true" className="pl-mark pl-mark-tr" />
          <span aria-hidden="true" className="pl-mark pl-mark-bl" />
          <span aria-hidden="true" className="pl-mark pl-mark-br" />
          <CoreBufferingIndicator className="pl-buffering">
            <span aria-hidden="true" className="pl-spinner" />
          </CoreBufferingIndicator>
        </div>
        <ChapterIndex onClose={() => setIndexOpen(false)} open={indexOpen} />
      </div>
      <Ruler />
      <Foot
        indexOpen={indexOpen}
        onIndexToggle={() => setIndexOpen((open) => !open)}
      />
      <ErrorDialog />
    </div>
  );
};

/** Plate with UI SDK controls. Render inside `PlatePlayer`; pass the `<Video>` as children. */
export const PlateSkin = ({
  children,
  className,
  style,
  theme = "night",
  locale,
  number = "01",
}: PlateSkinProps) => {
  const root = useRef<HTMLDivElement>(null);
  const status = useStatus();
  const fullscreen = usePlate((s) => s.isFullscreen);

  return (
    <I18nProvider langRootRef={root} locale={locale}>
      <Container
        className={clsx("media-skin media-container media-video plate-ui", className)}
        data-failed={flag(status === "error")}
        data-fullscreen={flag(fullscreen)}
        data-plate-theme={theme}
        data-preset="video"
        data-status={status}
        dir={locale === "ar" ? "rtl" : undefined}
        lang={locale}
        ref={root}
        style={style}
      >
        <PlateFrame number={number}>{children}</PlateFrame>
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
        <CoreHotkey action="toggleFullscreen" keys="f" />
        <CoreHotkey action="toggleSubtitles" keys="c" />
        <CoreHotkey action="togglePictureInPicture" keys="p" />
        <CoreStatusAnnouncer className="pl-visually-hidden" />
      </Container>
    </I18nProvider>
  );
};
