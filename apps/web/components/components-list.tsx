import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import type { PageTreeFolder, PageTreePage } from "@/lib/page-tree";
import {
  findBaseFolder,
  getAllPagesFromFolder,
  getSeparatedGroups,
} from "@/lib/page-tree";
import { source } from "@/lib/source";
import { cn } from "@/lib/utils";
import type { BaseName } from "@/registry/bases";

const getFolder = (name: string): PageTreeFolder | undefined => {
  for (const node of source.pageTree.children) {
    if (node.type === "folder" && node.name === name) {
      return node;
    }
  }
};

const ComponentGrid = ({
  className,
  pages,
}: {
  className?: string;
  pages: PageTreePage[];
}) => (
  <div
    className={cn(
      "grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-x-8 lg:gap-x-16 lg:gap-y-6 xl:gap-x-20",
      className
    )}
  >
    {pages.map((component) => (
      <Link
        className="inline-flex items-center gap-2 text-lg font-medium underline-offset-4 hover:underline md:text-base"
        href={component.url}
        key={component.$id}
        transitionTypes={["nav-forward"]}
      >
        {component.name}
      </Link>
    ))}
  </div>
);

export const ComponentsList = ({
  folderName = "Components",
  base,
  className,
}: {
  folderName?: string;
  base?: BaseName;
  className?: string;
}) => {
  const folder = getFolder(folderName);
  if (!folder) {
    return null;
  }

  // A base lists its items grouped by its meta.json separators (Components, Skins).
  const baseFolder = base ? findBaseFolder(folder, base) : undefined;
  if (baseFolder) {
    return getSeparatedGroups(
      baseFolder,
      folderName,
      `${ROUTES.DOCS_COMPONENTS}/${base}`
    ).map((group) => (
      <section key={group.label} className={cn("not-first:mt-10", className)}>
        <h2 className="mb-4 font-heading text-xl font-medium tracking-tight">
          {group.label}
        </h2>
        <ComponentGrid pages={group.pages} />
      </section>
    ));
  }

  const pages = getAllPagesFromFolder(folder).filter(
    (page) => page.url !== ROUTES.DOCS_COMPONENTS
  );

  return pages.length > 0 ? (
    <ComponentGrid className={className} pages={pages} />
  ) : null;
};
