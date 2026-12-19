import type { ReactNode, SVGProps } from "react";

export {
  AirPlayEnterIcon,
  AirPlayExitIcon,
  CastEnterIcon,
  CastExitIcon,
  CheckIcon,
  ChevronIcon,
  GearIcon,
  PipEnterIcon,
  PipExitIcon,
  SeekIcon,
  SpeechIcon,
  SpeedIcon,
  SpinnerIcon,
  SwitchesIcon,
} from "@videojs/react/icons/scaffold";

type IconProps = SVGProps<SVGSVGElement>;

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "square",
  strokeLinejoin: "miter",
  strokeWidth: 2.25,
} as const;

const Svg = ({
  children,
  stroked = false,
  ...props
}: IconProps & { children: ReactNode; stroked?: boolean }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    {...(stroked ? STROKE : { fill: "currentColor" })}
    {...props}
  >
    {children}
  </svg>
);

const Speaker = () => (
  <path
    d="M3.5 9h3.75L12.5 4.75v14.5L7.25 15H3.5z"
    fill="currentColor"
    stroke="none"
  />
);

/* The Slate icon set: chunky, square-capped marks, with viewfinder brackets for fullscreen. */

export const PlayIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M7 4.6v14.8a1 1 0 0 0 1.53.85l11.8-7.4a1 1 0 0 0 0-1.7L8.53 3.75A1 1 0 0 0 7 4.6Z" />
  </Svg>
);

export const PauseIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect height="16" rx="1" width="4.75" x="5.5" y="4" />
    <rect height="16" rx="1" width="4.75" x="13.75" y="4" />
  </Svg>
);

export const RestartIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M5 12a7 7 0 1 0 2.05-4.95" />
    <path d="M4.5 3.5V8H9" />
  </Svg>
);

export const VolumeHighIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <Speaker />
    <path d="M15.75 9.25a3.75 3.75 0 0 1 0 5.5" />
    <path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" />
  </Svg>
);

export const VolumeLowIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <Speaker />
    <path d="M15.75 9.25a3.75 3.75 0 0 1 0 5.5" />
  </Svg>
);

export const VolumeOffIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <Speaker />
    <path d="M16 9.5l5 5M21 9.5l-5 5" />
  </Svg>
);

export const FullscreenEnterIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15" />
    <path d="M12 10.5v3M10.5 12h3" strokeWidth="1.75" />
  </Svg>
);

export const FullscreenExitIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M9 3.5V9H3.5M20.5 9H15V3.5M15 20.5V15h5.5M3.5 15H9v5.5" />
  </Svg>
);

export const CaptionsOffIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <rect height="13.5" rx="2" width="18.5" x="2.75" y="5.25" />
    <path
      d="M10.5 10.1a2.1 2.1 0 1 0 0 3.8M17 10.1a2.1 2.1 0 1 0 0 3.8"
      strokeWidth="2"
    />
  </Svg>
);

export const CaptionsOnIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect height="15.5" rx="2.5" width="20.5" x="1.75" y="4.25" />
    <path
      d="M10.5 10.1a2.1 2.1 0 1 0 0 3.8M17 10.1a2.1 2.1 0 1 0 0 3.8"
      fill="none"
      strokeLinecap="square"
      strokeWidth="2"
      style={{ stroke: "var(--media-background, #000)" }}
    />
  </Svg>
);
