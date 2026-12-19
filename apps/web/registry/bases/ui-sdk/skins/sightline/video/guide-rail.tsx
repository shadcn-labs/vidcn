import type { MediaTextCue } from "@videojs/react";
import type { CSSProperties } from "react";

import type { PracticeLoop } from "./use-practice-loop";

export interface GuideRailProps {
  activeIndex: number;
  chapters: readonly MediaTextCue[];
  currentTime: number;
  duration: number;
  loop: PracticeLoop;
}

/** The guide rail: chapter segments, or the A–B range while a loop runs. Decorative; the chapter list and loop buttons carry the meaning. */
export const GuideRail = ({
  activeIndex,
  chapters,
  currentTime,
  duration,
  loop,
}: GuideRailProps) => {
  const durationKnown = Number.isFinite(duration) && duration > 0;
  const percent = (time: number) =>
    durationKnown ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0;
  const span = (start: number, end: number): CSSProperties => ({
    insetInlineStart: `${percent(start)}%`,
    width: `${percent(end) - percent(start)}%`,
  });
  const { range } = loop;
  let state = "empty";
  if (range) {
    state = "loop";
  } else if (chapters.length) {
    state = "chapters";
  }

  return (
    <div aria-hidden="true" className="sl-guide" data-state={state}>
      <div className="sl-guide-base" />
      {durationKnown &&
        chapters.map((cue, index) => (
          <span
            className={`sl-guide-segment${index === activeIndex ? " is-current" : ""}`}
            key={`${cue.startTime}-${index}`}
            style={span(cue.startTime, Math.min(cue.endTime, duration))}
          >
            <span className="sl-guide-index">{index + 1}</span>
          </span>
        ))}
      {range && (
        <span className="sl-loop-range" style={span(range.start, range.end)}>
          <span
            className="sl-loop-progress"
            style={{
              width: `${Math.max(0, Math.min(100, ((currentTime - range.start) / (range.end - range.start)) * 100))}%`,
            }}
          />
        </span>
      )}
      {loop.pointA !== null && (
        <span
          className="sl-point sl-point-a"
          style={{ insetInlineStart: `${percent(loop.pointA)}%` }}
        >
          A
        </span>
      )}
      {loop.pointB !== null && (
        <span
          className="sl-point sl-point-b"
          style={{ insetInlineStart: `${percent(loop.pointB)}%` }}
        >
          B
        </span>
      )}
    </div>
  );
};
