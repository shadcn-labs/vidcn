import { UiSdkIcon, VideojsIcon } from "@/components/icons";
import { uiSdkRegistryBase } from "@/registry/bases/ui-sdk/registry";
import { videojsRegistryBase } from "@/registry/bases/videojs/registry";

export const BASES = [
  {
    ...videojsRegistryBase,
    dependencies: ["@videojs/react"],
    description:
      "Player controls composed from Video.js React UI components such as TimeSlider, VolumeSlider, and Menu.",
    meta: {
      logo: VideojsIcon,
    },
    title: "Video.js",
    type: "registry:style" as const,
  },
  {
    ...uiSdkRegistryBase,
    dependencies: ["@videojs/react", "@ui-sdk/react", "@ui-sdk/core"],
    description:
      "The same controls built on UI SDK behaviors for sliders, menus, and listboxes, driven by the Video.js player store.",
    meta: {
      logo: UiSdkIcon,
    },
    title: "UI SDK",
    type: "registry:style" as const,
  },
] as const;

export type Base = (typeof BASES)[number];
export type BaseName = Base["name"];

export const DEFAULT_BASE = BASES[0].name;

export const BASE_NAMES = BASES.map((base) => base.name) as [
  BaseName,
  ...BaseName[],
];

export const getBase = (name: BaseName) =>
  BASES.find((base) => base.name === name);
