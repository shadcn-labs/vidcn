export const FALLBACK_SITE_ORIGIN = "https://videocn.vercel.app" as const;

const getBaseUrl = () => {
  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return process.env.SITE_URL ?? FALLBACK_SITE_ORIGIN;
};

const baseUrl = getBaseUrl();

export const SITE = {
  AUTHOR: {
    NAME: "Aniket Pawar",
    TWITTER: "@alaymanguy",
  },
  DESCRIPTION: {
    LONG: "VideoCN is an independent shadcn registry for Video.js v10 skins. Preview, install, and customize ready-to-use players.",
    SHORT: "Video.js v10 skins for shadcn",
  },
  KEYWORDS: [
    "shadcn",
    "shadcn registry",
    "Video.js",
    "Video.js v10",
    "video player skins",
    "video player UI",
  ] as const,
  NAME: "VideoCN",
  OG_IMAGE: `${baseUrl}/og`,
  REGISTRY: baseUrl,
  SLUG: "videocn",
  URL: baseUrl,
};

export const META_THEME_COLORS = {
  dark: "#09090b",
  light: "#ffffff",
};

export const UTM_PARAMS = {
  utm_source: new URL(baseUrl).hostname,
};
