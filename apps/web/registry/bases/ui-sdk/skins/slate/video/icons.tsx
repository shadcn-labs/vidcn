import type { ReactNode, SVGProps } from "react";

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

export const CheckIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

export const ChevronIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
);

export const GearIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <circle cx="12" cy="12" r="3.25" />
    <path d="M12 3.5v2.25M12 18.25v2.25M3.5 12h2.25M18.25 12h2.25M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18" />
  </Svg>
);

export const PipEnterIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <rect height="15" width="19" x="2.5" y="4.5" />
    <rect fill="currentColor" height="5" stroke="none" width="7" x="12" y="12" />
  </Svg>
);

export const PipExitIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <rect height="15" width="19" x="2.5" y="4.5" />
    <path d="M14 14l-5-5M9 13V9h4" />
  </Svg>
);

export const SeekIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M5 12a7 7 0 1 0 2.05-4.95" />
    <path d="M5 4v4.5h4.5" />
  </Svg>
);

export const SpeedIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M4.5 17a8.5 8.5 0 1 1 15 0" />
    <path d="M12 14l4.5-4.5" />
  </Svg>
);

export const SpinnerIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5" />
  </Svg>
);

export const SwitchesIcon = (props: IconProps) => (
  <Svg stroked {...props}>
    <path d="M4 8h16M4 16h16" />
    <circle cx="9" cy="8" fill="currentColor" r="2.25" stroke="none" />
    <circle cx="15" cy="16" fill="currentColor" r="2.25" stroke="none" />
  </Svg>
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
