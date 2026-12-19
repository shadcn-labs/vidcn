import type {
  Node as PageTreeNode,
  Root as PageTreeRoot,
} from "fumadocs-core/page-tree";

import { ROUTES } from "@/constants/routes";
import { EXCLUDED_SECTIONS, isComponentsFolder } from "@/lib/docs";
import { BASE_NAMES, DEFAULT_BASE } from "@/registry/bases";
import type { BaseName } from "@/registry/bases";

export type PageTreeFolder = Extract<PageTreeNode, { type: "folder" }>;
export type PageTreePage = Extract<PageTreeNode, { type: "page" }>;

export const getPagesFromFolder = (folder: PageTreeFolder): PageTreePage[] =>
  folder.children.filter(
    (child): child is PageTreePage => child.type === "page"
  );

export const getAllPagesFromFolder = (
  folder: PageTreeFolder
): PageTreePage[] => {
  const pages: PageTreePage[] = [];

  for (const child of folder.children) {
    if (child.type === "page") {
      pages.push(child);
    } else if (child.type === "folder") {
      pages.push(...getAllPagesFromFolder(child));
    }
  }

  return pages;
};

export interface TreeGroup {
  label: string;
  pages: PageTreePage[];
}

export const findBaseFolder = (
  folder: PageTreeFolder,
  base: string
): PageTreeFolder | undefined =>
  folder.children.find(
    (child): child is PageTreeFolder =>
      child.type === "folder" &&
      (child.$id === base || String(child.$id ?? "").endsWith(`/${base}`))
  );

export const getCurrentBase = (pathname: string): BaseName => {
  const base = pathname.match(/^\/docs\/components\/([^/]+)/)?.[1];
  return BASE_NAMES.includes(base as BaseName)
    ? (base as BaseName)
    : DEFAULT_BASE;
};

const folderLabel = (folder: PageTreeFolder) =>
  typeof folder.name === "string" ? folder.name : String(folder.name);

// Splits a folder's pages at its `---Label---` separators (e.g. Components, Skins).
export const getSeparatedGroups = (
  folder: PageTreeFolder,
  fallbackLabel: string,
  excludeUrl?: string
): TreeGroup[] => {
  const groups: TreeGroup[] = [];
  let current: TreeGroup = { label: fallbackLabel, pages: [] };

  for (const child of folder.children) {
    if (child.type === "separator") {
      if (current.pages.length > 0) {
        groups.push(current);
      }
      current = { label: String(child.name ?? fallbackLabel), pages: [] };
    } else if (child.type === "page" && child.url !== excludeUrl) {
      current.pages.push(child);
    }
  }
  if (current.pages.length > 0) {
    groups.push(current);
  }

  return groups;
};

// Sidebar groups: components show only the current base, split at its
// separators; section index pages are reached from the top-level nav instead.
export const getTreeGroups = (
  tree: PageTreeRoot,
  currentBase: BaseName
): TreeGroup[] => {
  const groups: TreeGroup[] = [];

  for (const item of tree.children) {
    if (item.type !== "folder" || EXCLUDED_SECTIONS.has(item.$id ?? "")) {
      continue;
    }

    if (isComponentsFolder(item)) {
      const baseFolder = findBaseFolder(item, currentBase);
      if (baseFolder) {
        groups.push(
          ...getSeparatedGroups(
            baseFolder,
            folderLabel(item),
            `${ROUTES.DOCS_COMPONENTS}/${currentBase}`
          )
        );
      }
      continue;
    }

    const pages = getPagesFromFolder(item);
    if (pages.length > 0) {
      groups.push({ label: folderLabel(item), pages });
    }
  }

  return groups;
};
