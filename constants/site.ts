export const FALLBACK_SITE_ORIGIN = "https://vidcn.vercel.app" as const;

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
    LONG: "vidcn is an independent shadcn registry for Video.js v10 components. Preview, install, and customize ready-to-use players.",
    SHORT: "Video.js v10 components for shadcn",
  },
  KEYWORDS: [
    "shadcn",
    "shadcn registry",
    "Video.js",
    "Video.js v10",
    "video player components",
    "video player UI",
  ] as const,
  NAME: "vidcn",
  OG_IMAGE: `${baseUrl}/og.png`,
  REGISTRY: baseUrl,
  SLUG: "vidcn",
  URL: baseUrl,
};

export const META_THEME_COLORS = {
  dark: "#09090b",
  light: "#ffffff",
};

export const UTM_PARAMS = {
  SOURCE: {
    utm_source: new URL(baseUrl).hostname,
  },
  SPONSOR: {
    utm_campaign: "sponsors_page",
    utm_medium: "sponsor",
  },
};
