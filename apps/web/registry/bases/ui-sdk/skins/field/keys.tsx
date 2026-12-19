"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { useContainer } from "@videojs/react";
import { clsx } from "clsx";
import type { ReactElement, ReactNode } from "react";

import { useFieldContext } from "./context";
import { useField } from "./player";

/** Starts playback, ignoring the rejection a pause or a blocked autoplay causes. */
export const tryPlay = async (play: () => Promise<void>) => {
  try {
    await play();
  } catch {
    // Paused again, or the browser wants a gesture first.
  }
};

export interface KeyTipProps {
  /** The tooltip text, which also names the key. */
  label: ReactNode;
  shortcut?: string;
  className?: string;
  /** The key: a UI SDK button, toggle or menu trigger. */
  trigger: ReactElement;
  children?: ReactNode;
}

/** A FIELD key with its plain ink tooltip and shortcut (Figma 169:164). */
export const KeyTip = ({
  label,
  shortcut,
  className,
  trigger,
  children,
}: KeyTipProps) => {
  const container = useContainer();
  return (
    <Tooltip container={container} shortcut={shortcut} type="label">
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent
        className={clsx("field-tooltip", className)}
        side="top"
        sideOffset={10}
      >
        <span className="field-tooltip-label">{label}</span>
        {shortcut ? <TooltipShortcut className="field-tooltip-key" /> : null}
      </TooltipContent>
    </Tooltip>
  );
};

const PlayIcons = () => (
  <>
    <span className="field-icon" data-icon="pause" />
    <span className="field-icon" data-icon="play" />
    <span className="field-icon" data-icon="replay" />
  </>
);

interface Transport {
  paused: boolean;
  ended: boolean;
}

const transportLabel = ({ paused, ended }: Transport) => {
  if (ended) {
    return "Replay";
  }
  return paused ? "Play" : "Pause";
};

/** Plays, pauses, or replays from the start once the video has ended. */
export const useTransport = () => {
  const state = useField((s) => ({
    ended: s.ended,
    pause: s.pause,
    paused: s.paused,
    play: s.play,
    seek: s.seek,
    started: s.started,
  }));
  const toggle = async () => {
    if (state.ended) {
      await state.seek(0);
      await tryPlay(state.play);
    } else if (state.paused) {
      await tryPlay(state.play);
    } else {
      state.pause();
    }
  };
  return { ...state, label: transportLabel(state), toggle };
};

const transportAttrs = (state: Transport & { started: boolean }) => ({
  "data-ended": state.ended ? "" : undefined,
  "data-paused": state.paused ? "" : undefined,
  "data-started": state.started ? "" : undefined,
});

/** The 58px play key at the end of the row. */
export const PlayKey = () => {
  const transport = useTransport();
  return (
    <KeyTip
      label={transport.label}
      shortcut="k"
      trigger={
        <Button
          className="field-key field-play"
          onClick={transport.toggle}
          {...transportAttrs(transport)}
        />
      }
    >
      <PlayIcons />
    </KeyTip>
  );
};

/** The big centred key (Ready style), shown while paused. */
export const BigPlayKey = () => {
  const transport = useTransport();
  return (
    <Button
      aria-label={transport.label}
      className="field-key field-play field-bigplay"
      onClick={transport.toggle}
      {...transportAttrs(transport)}
    >
      <PlayIcons />
    </Button>
  );
};

export const hasCaptionTracks = (tracks: readonly { kind: string }[]) =>
  tracks.some((t) => t.kind === "captions" || t.kind === "subtitles");

/** Captions key: dimmed with a reason when the video has none (state 09). */
export const CaptionsKey = () => {
  const { showing, toggle, tracks } = useField((s) => ({
    showing: s.subtitlesShowing,
    toggle: s.toggleSubtitles,
    tracks: s.textTrackList,
  }));
  const available = hasCaptionTracks(tracks);
  let label = "No captions for this video";
  if (available) {
    label = showing ? "Disable captions" : "Enable captions";
  }
  return (
    <KeyTip
      className="field-tooltip-cc"
      label={label}
      shortcut={available ? "c" : undefined}
      trigger={
        <Button
          className="field-key field-key-icon field-cc"
          data-active={showing ? "" : undefined}
          disabled={!available}
          focusableWhenDisabled
          onClick={() => toggle()}
        />
      }
    >
      <span className="field-icon" data-icon="captions" />
    </KeyTip>
  );
};

/** Opens the FIELD window where Document PiP exists, the browser's PiP elsewhere. */
export const usePictureInPicture = () => {
  const { docPip } = useFieldContext();
  const pip = useField((s) => ({
    active: s.isPictureInPicture,
    availability: s.pictureInPictureAvailability,
    enter: s.requestPictureInPicture,
    exit: s.exitPictureInPicture,
  }));
  const active = pip.active || docPip.active;
  const toggle = async () => {
    if (pip.active) {
      await pip.exit();
    } else if (docPip.supported || docPip.active) {
      docPip.toggle();
    } else {
      await pip.enter();
    }
  };
  return {
    active,
    available: pip.availability === "available" || docPip.supported,
    label: active ? "Exit picture-in-picture" : "Enter picture-in-picture",
    toggle,
  };
};

export const PipKey = () => {
  const pip = usePictureInPicture();
  return (
    <KeyTip
      label={pip.label}
      shortcut="p"
      trigger={
        <Button
          className="field-key field-key-icon field-pip"
          data-pip={pip.active ? "" : undefined}
          disabled={!pip.available}
          focusableWhenDisabled
          onClick={pip.toggle}
        />
      }
    >
      <span className="field-icon" data-icon="pip" />
    </KeyTip>
  );
};

export const useFullscreen = () => {
  const fs = useField((s) => ({
    active: s.isFullscreen,
    availability: s.fullscreenAvailability,
    enter: s.requestFullscreen,
    exit: s.exitFullscreen,
  }));
  const toggle = async () => {
    try {
      await (fs.active ? fs.exit() : fs.enter());
    } catch {
      // The browser refused: nothing to undo.
    }
  };
  return {
    active: fs.active,
    available: fs.availability === "available",
    label: fs.active ? "Exit fullscreen" : "Enter fullscreen",
    toggle,
  };
};

export const FullscreenKey = () => {
  const fs = useFullscreen();
  return (
    <KeyTip
      label={fs.label}
      shortcut="f"
      trigger={
        <Button
          className="field-key field-key-icon field-fs"
          data-fullscreen={fs.active ? "" : undefined}
          disabled={!fs.available}
          focusableWhenDisabled
          onClick={fs.toggle}
        />
      }
    >
      <span className="field-icon" data-icon="fullscreen" />
      <span className="field-icon" data-icon="fullscreen-exit" />
    </KeyTip>
  );
};
