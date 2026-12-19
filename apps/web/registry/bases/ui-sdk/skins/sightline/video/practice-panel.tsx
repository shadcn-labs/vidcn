"use client";

import { Button } from "@ui-sdk/react/button";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import type { Ref } from "react";

import { useSightline } from "../player";
import { formatPoint } from "./format";
import { Icon } from "./icons";
import type { Label } from "./use-label";
import type { PracticeLoop } from "./use-practice-loop";

const RATES = [0.75, 1, 1.25, 1.5, 2];

export interface PracticePanelProps {
  label: Label;
  loop: PracticeLoop;
  onReset: () => void;
  onToolsOpenChange: (open: boolean) => void;
  toolsId: string;
  toolsOpen: boolean;
  toolsTrigger: Ref<HTMLButtonElement>;
}

/** Practice mode: playback speeds and the A–B loop. */
export const PracticePanel = ({
  label,
  loop,
  onReset,
  onToolsOpenChange,
  toolsId,
  toolsOpen,
  toolsTrigger,
}: PracticePanelProps) => {
  const store = useSightline();
  const { playbackRate, playbackRateAvailability, playbackRates } =
    useSightline((s) => ({
      playbackRate: s.playbackRate,
      playbackRateAvailability: s.playbackRateAvailability,
      playbackRates: s.playbackRates,
    }));

  return (
    <div className="sl-practice" data-tools-open={toolsOpen || undefined}>
      <div className="sl-practice-label">
        <span className="sl-kicker">{label("Practice")}</span>
        <span>{label("One detail. Your pace.")}</span>
      </div>
      <Button
        aria-controls={toolsId}
        aria-expanded={toolsOpen}
        className="sl-tools-trigger"
        onClick={() => onToolsOpenChange(!toolsOpen)}
        ref={toolsTrigger}
      >
        <Icon name="loop" />
        <span>{label("Speed & loop")}</span>
        <b>{playbackRate}×</b>
        <span aria-hidden="true">{toolsOpen ? "−" : "+"}</span>
      </Button>
      <div className="sl-practice-actions" id={toolsId}>
        <ToggleGroup
          aria-label={label("Playback speed")}
          className="sl-rates"
          deselectable={false}
          onValueChange={([rate]) => {
            if (rate) {
              store.setPlaybackRate(Number(rate));
            }
          }}
          value={[String(playbackRate)]}
        >
          {RATES.map((rate) => (
            <Toggle
              aria-label={`${rate}× ${label("speed")}`}
              disabled={
                playbackRateAvailability !== "available" ||
                !playbackRates.includes(rate)
              }
              key={rate}
              value={String(rate)}
            >
              {rate}×
            </Toggle>
          ))}
        </ToggleGroup>
        <div
          aria-label={label("A–B practice loop")}
          className="sl-loop-buttons"
          role="group"
        >
          <Button
            aria-label={`${label("Set loop start A")}${loop.pointA === null ? "" : `, ${formatPoint(loop.pointA)}`}`}
            disabled={!loop.canLoop}
            onClick={loop.captureA}
          >
            <b>A</b>
            <span>
              {loop.pointA === null
                ? label("Set start")
                : formatPoint(loop.pointA)}
            </span>
          </Button>
          <Button
            aria-label={`${label("Set loop end B")}${loop.pointB === null ? "" : `, ${formatPoint(loop.pointB)}`}`}
            disabled={!loop.canLoop || loop.pointA === null}
            onClick={loop.captureB}
          >
            <b>B</b>
            <span>
              {loop.pointB === null
                ? label("Set end")
                : formatPoint(loop.pointB)}
            </span>
          </Button>
          <Button
            aria-label={label("Reset loop")}
            className="sl-reset"
            disabled={loop.pointA === null && loop.pointB === null}
            onClick={onReset}
          >
            <Icon name="reset" />
            <span>{label("Reset")}</span>
          </Button>
        </div>
        {!loop.canLoop && (
          <p className="sl-loop-note">
            {label(
              "A–B needs a seekable, on-demand native video at least 0.25 seconds long."
            )}
          </p>
        )}
      </div>
    </div>
  );
};
