import type { InferPageType } from "fumadocs-core/source";

import { source } from "@/lib/source";

type ChangelogPage = InferPageType<typeof source>;

export interface ChangelogIndex {
  latest: ChangelogPage[];
  older: ChangelogPage[];
}

const LATEST_RELEASE_COUNT = 5;

export const getChangelogPages = () =>
  source
    .getPages()
    .filter((page) => page.slugs[0] === "changelog" && page.slugs.length > 1)
    .toSorted((a, b) => (b.data.date ?? "").localeCompare(a.data.date ?? ""));

export const getChangelogIndex = (): ChangelogIndex => {
  const pages = getChangelogPages();
  return {
    latest: pages.slice(0, LATEST_RELEASE_COUNT),
    older: pages.slice(LATEST_RELEASE_COUNT),
  };
};
