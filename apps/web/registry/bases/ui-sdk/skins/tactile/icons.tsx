/*
 * Tactile icon family, drawn on an 18×18 grid. Strokes are 1.4 (glyphs), 1.5 (fullscreen), or 1.6 (play/pause,
 * chevron, check); the play triangle is the only filled glyph.
 */
import type { ReactNode, SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

const Svg = ({
  children,
  ...props
}: IconProps & { children: ReactNode }) => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 18 18" {...props}>
    {children}
  </svg>
);

const stroke = (width: number, join = true) => ({
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: join ? ("round" as const) : undefined,
  strokeWidth: width,
});

/** Play and pause share one glyph: two quads whose `d` morphs (in CSS) between the triangle halves and the bars. */
export const PlayPauseIcon = (props: IconProps) => (
  <Svg fill="currentColor" {...props}>
    <path
      className="tactile-pp tactile-pp-left"
      d="M5.5 3.6 L9.75 6.3 L9.75 11.7 L5.5 14.4 Z"
    />
    <path
      className="tactile-pp tactile-pp-right"
      d="M9.75 6.3 L14 9 L14 9 L9.75 11.7 Z"
    />
  </Svg>
);

export const PlayIcon = (props: IconProps) => (
  <Svg fill="currentColor" {...props}>
    <path d="M5.5 3.6 14 9l-8.5 5.4z" />
  </Svg>
);

export const PauseIcon = (props: IconProps) => (
  <Svg {...stroke(1.6, false)} {...props}>
    <path d="M6.5 4v10M11.5 4v10" />
  </Svg>
);

/** Replay: Lucide's rotate-ccw geometry scaled 24 → 18. */
export const RestartIcon = (props: IconProps) => (
  <Svg {...stroke(1.5)} {...props}>
    <path d="M2.25 9a6.75 6.75 0 1 0 6.75-6.75A7.31 7.31 0 0 0 3.945 4.305L2.25 6" />
    <path d="M2.25 2.25V6h3.75" />
  </Svg>
);

const SPEAKER = "M2.5 6.7h2.8l3.9-3.2v11l-3.9-3.2H2.5z";

export const VolumeHighIcon = (props: IconProps) => (
  <Svg {...stroke(1.4)} {...props}>
    <path d={SPEAKER} />
    <path d="M12 6.3a3.8 3.8 0 0 1 0 5.4M14 4.3a6.6 6.6 0 0 1 0 9.4" />
  </Svg>
);

export const VolumeLowIcon = (props: IconProps) => (
  <Svg {...stroke(1.4)} {...props}>
    <path d={SPEAKER} />
    <path d="M12 6.3a3.8 3.8 0 0 1 0 5.4" />
  </Svg>
);

export const VolumeOffIcon = (props: IconProps) => (
  <Svg {...stroke(1.4)} {...props}>
    <path d={SPEAKER} />
    <path d="M12 7l4 4M16 7l-4 4" />
  </Svg>
);

export const FullscreenEnterIcon = (props: IconProps) => (
  <Svg {...stroke(1.5)} {...props}>
    <path d="M2.5 6.5v-4h4M11.5 2.5h4v4M15.5 11.5v4h-4M6.5 15.5h-4v-4" />
  </Svg>
);

/** Exit mirrors enter: the same 13px optical box, arms turned inward. */
export const FullscreenExitIcon = (props: IconProps) => (
  <Svg {...stroke(1.5)} {...props}>
    <path d="M7 2.5V7H2.5M11 2.5V7h4.5M15.5 11H11v4.5M2.5 11H7v4.5" />
  </Svg>
);

/** The frame with two lines of text, a short one over a long one. */
export const CaptionsIcon = (props: IconProps) => (
  <Svg {...stroke(1.4, false)} {...props}>
    <rect height="10" rx="2.5" width="14" x="2" y="4" />
    <path d="M5 10.2h8M6.75 7.8h4.5" />
  </Svg>
);

/** Three faders; the knobs are filled with the key face so the lines stop at them. */
export const SettingsIcon = (props: IconProps) => (
  <Svg {...stroke(1.4, false)} {...props}>
    <path d="M2.5 5h13M2.5 9h13M2.5 13h13" />
    <rect className="tactile-knob" height="3.6" rx="1" width="2.8" x="5" y="3.2" />
    <rect
      className="tactile-knob"
      height="3.6"
      rx="1"
      width="2.8"
      x="10.5"
      y="7.2"
    />
    <rect
      className="tactile-knob"
      height="3.6"
      rx="1"
      width="2.8"
      x="6.5"
      y="11.2"
    />
  </Svg>
);

export const ChevronIcon = (props: IconProps) => (
  <Svg {...stroke(1.6)} {...props}>
    <path d="M6.5 4l5 5-5 5" />
  </Svg>
);

export const CheckIcon = (props: IconProps) => (
  <Svg {...stroke(1.6)} {...props}>
    <path d="M4 9.5l3.2 3.2L14 6" />
  </Svg>
);
