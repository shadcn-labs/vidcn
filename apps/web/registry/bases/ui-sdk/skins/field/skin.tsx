"use client";

/*
 * FIELD — a Video.js 10 skin
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: React root for the UI SDK variant. Keys, wheel, tray,
 * tooltips and the settings menu are UI SDK behaviors driven by the Video.js store.
 */
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Container, useContainer } from "@videojs/react";
import { clsx } from "clsx";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";

import {
  CoreGesture,
  CoreHotkey,
  CoreStatusAnnouncer,
} from "../lib/core-behaviors";

import { FieldContext } from "./context";
import type {
  Bubble,
  BubbleOptions,
  DocPip,
  FieldContextValue,
  Size,
} from "./context";
import { formatCounter, formatShort } from "./counter";
import {
  BigPlayKey,
  CaptionsKey,
  FullscreenKey,
  KeyTip,
  PipKey,
  PlayKey,
  tryPlay,
} from "./keys";
import { useField } from "./player";
import { PositionPill } from "./position-pill";
import { KeySounds, readKeySoundsPref } from "./sounds";
import { SpeedKey, TRAY_RATES } from "./speed";
import { Strip, trySeek } from "./strip";
import type { Chapter } from "./strip";
import { useAccentGuard } from "./theme";
import type { Theme } from "./theme";
import "./field.css";

export interface FieldSkinProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Shown on the chip, the Ready card and the ended card. */
  title?: string;
  theme?: Theme;
  /** Key colour; corrected when it can't be read on the keys. */
  accent?: string;
}

const SIZE_STEPS: [number, Size][] = [
  [900, "xl"],
  [600, "m"],
  [400, "s"],
];
const BUBBLE_MS = 900;
const JUMPS = [-30, -10, 10, 30];

// Document Picture-in-Picture (the FIELD window) isn't part of this port;
// the PiP key falls back to the browser's video PiP.
const NO_DOC_PIP: DocPip = {
  active: false,
  close: () => undefined,
  supported: false,
  toggle: () => undefined,
};

const optionClass = "field-option";

/** Settings: speed, captions and key sounds (Figma 174:1011). */
const SettingsKey = ({
  soundsOn,
  onSoundsChange,
}: {
  soundsOn: boolean;
  onSoundsChange: (on: boolean) => void;
}) => {
  const container = useContainer();
  const { rate, selectTrack, setRate, textTracks } = useField((s) => ({
    rate: s.playbackRate,
    selectTrack: s.selectSubtitlesTrack,
    setRate: s.setPlaybackRate,
    textTracks: s.textTrackList,
  }));
  const captions = textTracks.filter(
    (track) => track.kind === "captions" || track.kind === "subtitles"
  );
  const showing = captions.find((track) => track.mode === "showing");

  return (
    <Menu container={container}>
      <KeyTip
        label="Settings"
        trigger={
          <MenuTrigger
            aria-label="Settings"
            className="field-key field-key-icon field-settings"
          />
        }
      >
        <span className="field-icon" data-icon="settings" />
      </KeyTip>
      <MenuContent
        align="end"
        className="field-menu"
        side="top"
        sideOffset={12}
      >
        <div className="field-menu-content">
          <MenuGroup className="field-group field-group-speed">
            <MenuGroupLabel className="field-group-label">Speed</MenuGroupLabel>
            <MenuRadioGroup
              className="field-chips"
              onValueChange={(value) => setRate(Number(value))}
              value={String(rate)}
            >
              {TRAY_RATES.map((option) => (
                <MenuRadioItem
                  className="field-chip-option"
                  key={option}
                  label={`${option}×`}
                  value={String(option)}
                >
                  {option}×
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuGroup>
          {captions.length > 0 ? (
            <MenuGroup className="field-group field-group-captions">
              <MenuGroupLabel className="field-group-label">
                Captions · from the stream
              </MenuGroupLabel>
              <MenuRadioGroup
                className="field-options"
                onValueChange={(value) => selectTrack(value === "off" ? null : value)}
                value={showing?.id ?? "off"}
              >
                {[{ id: "off", label: "Off" }, ...captions].map((track) => (
                  <MenuRadioItem
                    className={optionClass}
                    key={track.id}
                    label={track.label || track.id}
                    value={track.id}
                  >
                    <span>{track.label || track.id}</span>
                    <span className="field-option-value">
                      <MenuItemIndicator className="field-check">✓</MenuItemIndicator>
                    </span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
          ) : null}
          <MenuGroup className="field-group">
            <MenuGroupLabel className="field-group-label">Key sounds</MenuGroupLabel>
            <MenuItem
              className={optionClass}
              closeOnSelect={false}
              label="Tape clicks on keys"
              onSelect={() => onSoundsChange(!soundsOn)}
            >
              <span>Tape clicks on keys</span>
              <span className="field-option-value">{soundsOn ? "On" : "Off"}</span>
            </MenuItem>
          </MenuGroup>
        </div>
      </MenuContent>
    </Menu>
  );
};

/** The paused shelf: start over, chapters and jumps (SPEC §6). */
const Shelf = ({
  chapters,
  currentTime,
  onClose,
}: {
  chapters: Chapter[];
  currentTime: number;
  onClose: () => void;
}) => {
  const seek = useField((s) => s.seek);

  return (
    <div
      aria-label="Paused"
      className="field-shelf"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
      role="dialog"
    >
      <button
        className="field-shelf-row field-shelf-restart"
        onClick={() => trySeek(seek, 0)}
        type="button"
      >
        <span>Start over</span>
        <span className="field-shelf-time">{formatShort(0)}</span>
      </button>
      {chapters.length > 0 ? (
        <div className="field-shelf-chapters">
          <p className="field-shelf-label">Chapters · from the video</p>
          <div className="field-shelf-list">
            {chapters.map((chapter) => (
              <button
                className="field-shelf-row field-shelf-chapter"
                data-current={
                  currentTime >= chapter.start && currentTime < chapter.end
                    ? ""
                    : undefined
                }
                key={chapter.start}
                onClick={() => trySeek(seek, chapter.start)}
                type="button"
              >
                <span>{chapter.title}</span>
                <span className="field-shelf-time">
                  {formatShort(chapter.start)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="field-shelf-jumps">
        {JUMPS.map((delta) => (
          <button
            key={delta}
            onClick={() => trySeek(seek, Math.max(0, currentTime + delta))}
            type="button"
          >
            {delta < 0 ? `−${-delta}s` : `+${delta}s`}
          </button>
        ))}
      </div>
      <p aria-hidden="true" className="field-shelf-esc">
        <kbd>Esc</kbd>hide
      </p>
    </div>
  );
};

/** FIELD with UI SDK controls. Render inside `FieldPlayer`; pass the `<Video>` as children. */
export const FieldSkin = ({
  children,
  className,
  style,
  title = "Video",
  theme = "putty",
  accent,
}: FieldSkinProps) => {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>("m");
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [message, setMessage] = useState("");
  const [locks, setLocks] = useState<ReadonlySet<string>>(new Set());
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [soundsOn, setSoundsOn] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(true);
  const bubbleTimer = useRef(0);
  const bubbleId = useRef(0);
  const lastInputAt = useRef(0);
  const level = useRef({ muted: false, volume: 1 });

  const state = useField((s) => ({
    controlsVisible: s.controlsVisible,
    currentTime: s.currentTime,
    duration: s.duration,
    ended: s.ended,
    error: s.error,
    muted: s.muted,
    paused: s.paused,
    chapterCues: s.chaptersCues,
    pip: s.isPictureInPicture,
    play: s.play,
    started: s.started,
    streamType: s.streamType,
    textTracks: s.textTrackList,
    volume: s.volume,
    waiting: s.waiting,
  }));
  level.current = { muted: state.muted, volume: state.volume };

  const sounds = useMemo(() => new KeySounds(() => level.current), []);
  const chapters = useMemo<Chapter[]>(
    () =>
      state.chapterCues.map((cue) => ({
        end: cue.endTime,
        start: cue.startTime,
        title: cue.text,
      })),
    [state.chapterCues]
  );
  const live = state.streamType === "live";

  useAccentGuard(root, theme, accent);

  useEffect(() => {
    const on = readKeySoundsPref();
    sounds.enabled = on;
    setSoundsOn(on);
  }, [sounds]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        const width = entry.contentRect.width;
        setSize(SIZE_STEPS.find(([min]) => width >= min)?.[1] ?? "xs");
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(bubbleTimer.current), []);

  // The shelf comes back every time playback pauses.
  useEffect(() => {
    if (state.paused) {
      setShelfOpen(true);
    }
  }, [state.paused]);

  const lock = useCallback((why: string, on: boolean) => {
    setLocks((current) => {
      if (current.has(why) === on) {
        return current;
      }
      const next = new Set(current);
      if (on) {
        next.add(why);
      } else {
        next.delete(why);
      }
      return next;
    });
  }, []);

  const hideBubble = useCallback(() => {
    window.clearTimeout(bubbleTimer.current);
    setBubble(null);
  }, []);

  const showBubble = useCallback(
    (anchor: HTMLElement | null, text: string, options?: BubbleOptions) => {
      const pill = anchor?.closest(".field-pill");
      const left =
        anchor && pill
          ? anchor.getBoundingClientRect().left -
            pill.getBoundingClientRect().left +
            anchor.offsetWidth / 2
          : 0;
      bubbleId.current += 1;
      setBubble({ id: bubbleId.current, left, text });
      window.clearTimeout(bubbleTimer.current);
      if (!options?.persist) {
        bubbleTimer.current = window.setTimeout(
          () => setBubble(null),
          options?.ms ?? BUBBLE_MS
        );
      }
    },
    []
  );

  const context = useMemo<FieldContextValue>(
    () => ({
      announce: setMessage,
      bubble,
      docPip: NO_DOC_PIP,
      hideBubble,
      lastInput: () => lastInputAt.current,
      lock,
      root,
      showBubble,
      size,
      sounds,
    }),
    [bubble, hideBubble, lock, showBubble, size, sounds]
  );

  const setKeySounds = (on: boolean) => {
    sounds.set(on);
    setSoundsOn(on);
  };

  const noCaptions = !state.textTracks.some(
    (track) => track.kind === "captions" || track.kind === "subtitles"
  );
  const length = Number.isFinite(state.duration)
    ? formatShort(state.duration)
    : "";
  const shelf =
    shelfOpen && state.paused && state.started && !state.ended && !state.error;
  const flag = (on: boolean) => (on ? "" : undefined);

  return (
    <FieldContext.Provider value={context}>
      <Container
        aria-label={title}
        className={clsx("field", className)}
        data-field-calm={flag(locks.size > 0)}
        data-field-error={flag(Boolean(state.error))}
        data-field-live={flag(live)}
        data-field-loading={flag(state.waiting)}
        data-field-no-captions={flag(noCaptions)}
        data-field-pip={flag(state.pip)}
        data-field-scrubbing={flag(scrubTime !== null)}
        data-field-shelf={flag(shelf)}
        data-field-size={size}
        data-field-theme={theme}
        onKeyDownCapture={() => {
          lastInputAt.current = performance.now();
        }}
        onPointerDownCapture={() => {
          lastInputAt.current = performance.now();
        }}
        ref={root}
        style={style}
      >
        {children}

        <div className="field-chip">
          {live ? <span className="field-chip-badge">Live</span> : null}
          <span className="field-chip-title">{title}</span>
        </div>

        <div aria-hidden="true" className="field-rail" />

        <div className="field-center">
          <BigPlayKey />
          <div className="field-ready">
            <p className="field-ready-title">{title}</p>
            <p className="field-ready-meta">
              <span className="field-ready-length">{length}</span>
            </p>
          </div>
        </div>

        {state.ended ? (
          <div className="field-ended">
            <button
              className="field-again"
              onClick={() => tryPlay(state.play)}
              type="button"
            >
              Watch again?
            </button>
            <p className="field-ended-meta">
              <span>{title}</span>
              <span className="field-ready-length">{length}</span>
            </p>
          </div>
        ) : null}

        {state.error ? (
          <div className="field-error" role="alertdialog" aria-label="Can’t play this video">
            <div className="field-error-card">
              <p className="field-error-title">Can’t play this video</p>
              <p className="field-error-text">
                The stream stopped responding. Check your connection and try
                again.
              </p>
              <button
                className="field-error-retry"
                onClick={() => tryPlay(state.play)}
                type="button"
              >
                Try again
              </button>
            </div>
          </div>
        ) : null}

        {shelf ? (
          <Shelf
            chapters={chapters}
            currentTime={state.currentTime}
            onClose={() => setShelfOpen(false)}
          />
        ) : null}

        <div className="field-controls">
          <div className="field-scrim" />
          <div className="field-controls-content">
            <Strip
              chapters={chapters}
              controlsVisible={state.controlsVisible}
              live={live}
              onPreview={setPreviewing}
              onScrub={setScrubTime}
            />
            <div className="field-row" data-previewing={flag(previewing)}>
              <PositionPill
                counter={formatCounter(scrubTime ?? state.currentTime)}
                roll={scrubTime !== null}
              />
              <div className="field-row-gap" />
              <div
                aria-label="Playback options"
                className="field-pill field-pill-right"
                role="group"
              >
                <CaptionsKey />
                <SpeedKey />
                <PipKey />
                <SettingsKey
                  onSoundsChange={setKeySounds}
                  soundsOn={soundsOn}
                />
                <FullscreenKey />
              </div>
              <PlayKey />
            </div>
          </div>
        </div>

        <CoreHotkey action="togglePaused" keys="Space" />
        <CoreHotkey action="togglePaused" keys="k" />
        <CoreHotkey action="toggleMuted" keys="m" />
        <CoreHotkey action="seekStep" keys="ArrowRight" value={10} />
        <CoreHotkey action="seekStep" keys="ArrowLeft" value={-10} />
        <CoreHotkey action="seekStep" keys="l" value={10} />
        <CoreHotkey action="seekStep" keys="j" value={-10} />
        <CoreHotkey action="seekToPercent" keys="0-9" />
        <CoreHotkey action="toggleFullscreen" keys="f" />
        <CoreHotkey action="toggleSubtitles" keys="c" />
        <CoreHotkey action="togglePictureInPicture" keys="p" />
        <CoreGesture action="togglePaused" pointer="mouse" region="center" type="tap" />
        <CoreGesture action="toggleControls" pointer="touch" type="tap" />
        <CoreGesture
          action="seekStep"
          pointer="touch"
          region="left"
          type="doubletap"
          value={-10}
        />
        <CoreGesture
          action="seekStep"
          pointer="touch"
          region="right"
          type="doubletap"
          value={10}
        />
        <CoreStatusAnnouncer className="field-sr" />
        <p aria-live="polite" className="field-sr">
          {message}
        </p>
      </Container>
    </FieldContext.Provider>
  );
};
