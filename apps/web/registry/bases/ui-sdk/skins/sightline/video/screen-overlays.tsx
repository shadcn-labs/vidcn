"use client";

import { Button } from "@ui-sdk/react/button";

import { CoreBufferingIndicator } from "../../lib/core-behaviors";

import { useSightline, useSightlineMedia } from "../player";
import { Icon } from "./icons";
import type { Label } from "./use-label";

export interface ScreenOverlaysProps {
  label: Label;
  /** Whether an A–B loop runs; it hides the ended screen, since the loop returns to A. */
  looping: boolean;
}

/** Loading, error and ended states over the video. */
export const ScreenOverlays = ({ label, looping }: ScreenOverlaysProps) => {
  const store = useSightline();
  const media = useSightlineMedia();
  const { ended, error } = useSightline((s) => ({
    ended: s.ended,
    error: s.error,
  }));
  const nativeMedia =
    typeof HTMLMediaElement !== "undefined" && media instanceof HTMLMediaElement
      ? media
      : null;

  const replay = async () => {
    try {
      await store.play();
    } catch {
      // Blocked by the browser's autoplay policy.
    }
  };

  return (
    <>
      <CoreBufferingIndicator className="sl-loading">
        <span className="sl-loader" />
        {label("Loading the moment…")}
      </CoreBufferingIndicator>
      {error && (
        <div className="sl-error" role="alert">
          <span className="sl-kicker">SIGHTLINE</span>
          <h3>{label("This moment could not load.")}</h3>
          <p>{label("Check your connection or try another source.")}</p>
          {nativeMedia && (
            <Button onClick={() => nativeMedia.load()}>
              {label("Try again")}
            </Button>
          )}
        </div>
      )}
      {ended && !looping && (
        <div className="sl-ended">
          <span>{label("A moment worth another look.")}</span>
          <Button className="sl-replay" onClick={replay}>
            <Icon name="reset" />
            {label("Watch again")}
          </Button>
        </div>
      )}
    </>
  );
};
