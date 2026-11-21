import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { isSkinsFolder } from "@/lib/docs";
import type { PageTreeFolder, PageTreePage } from "@/lib/page-tree";
import { getAllPagesFromFolder, getPagesFromFolder } from "@/lib/page-tree";
import { source } from "@/lib/source";

const getFolder = (name: string): PageTreeFolder | undefined => {
  for (const node of source.pageTree.children) {
    if (node.type === "folder" && node.name === name) {
      return node;
    }
  }
};

const SkinGrid = ({ pages }: { pages: PageTreePage[] }) => (
  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-x-8 lg:gap-x-16 lg:gap-y-6 xl:gap-x-20">
    {pages.map((skin) => (
      <Link
        className="inline-flex items-center gap-2 text-lg font-medium underline-offset-4 hover:underline md:text-base"
        href={skin.url}
        key={skin.$id}
        transitionTypes={["nav-forward"]}
      >
        {skin.name}
      </Link>
    ))}
  </div>
);

export const SkinsList = ({
  folderName = "Skins",
}: {
  folderName?: string;
}) => {
  const folder = getFolder(folderName);
  if (!folder) {
    return null;
  }

  if (!isSkinsFolder(folder)) {
    const pages = getPagesFromFolder(folder);
    if (pages.length === 0) {
      return null;
    }
    return <SkinGrid pages={pages} />;
  }

  const pages = getAllPagesFromFolder(folder).filter(
    (page) => page.url !== ROUTES.DOCS_SKINS
  );
  if (pages.length === 0) {
    return null;
  }

  return <SkinGrid pages={pages} />;
};
