import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { source } from "@/lib/source";
import { cn } from "@/lib/utils";
import { BASE_NAMES, BASES, getBase } from "@/registry/bases";
import type { BaseName } from "@/registry/bases";

// Slug depth at which a page carries the switcher: `components/<base>` lists that
// base's items and `components/<base>/<name>` documents one of them.
const SWITCHER_SLUG_DEPTH: Record<string, number | undefined> = {
  components: 2,
};

export const getDocsBaseSwitcherProps = (slug?: string[]) => {
  const [section = "", base = "", ...rest] = slug ?? [];
  const depth = SWITCHER_SLUG_DEPTH[section];

  if (
    !depth ||
    rest.length + 2 < depth ||
    !BASE_NAMES.includes(base as BaseName)
  ) {
    return null;
  }

  return { base, section, slug: rest.join("/") || undefined };
};

export const DocsBaseSwitcher = ({
  base,
  slug,
  section,
  className,
}: {
  base: string;
  slug?: string;
  section: string;
  className?: string;
}) => {
  const activeBase = getBase(base as (typeof BASES)[number]["name"]);
  const tabClassName =
    "relative inline-flex items-center justify-center gap-1 whitespace-nowrap pt-1 pb-0.5 text-base font-medium text-muted-foreground transition-colors after:absolute after:inset-x-0 after:bottom-[-4px] after:h-0.5 after:bg-foreground after:opacity-0 after:transition-opacity hover:text-foreground data-[active=true]:text-foreground data-[active=true]:after:opacity-100";

  return (
    <div className={cn("inline-flex w-full items-center gap-6", className)}>
      {BASES.map((baseItem) => {
        const path = [section, baseItem.name, ...(slug ? slug.split("/") : [])];

        // Skins exist only in the Video.js base; show other bases as unavailable.
        if (!source.getPage(path)) {
          return (
            <span
              key={baseItem.name}
              aria-disabled="true"
              title={`Not available in ${baseItem.title}`}
              className={cn(
                tabClassName,
                "cursor-not-allowed opacity-50 hover:text-muted-foreground"
              )}
            >
              {baseItem.title}
            </span>
          );
        }

        return (
          <Link
            key={baseItem.name}
            href={`${ROUTES.DOCS}/${path.join("/")}`}
            data-active={base === baseItem.name}
            className={tabClassName}
          >
            {baseItem.title}
          </Link>
        );
      })}
      {activeBase?.meta?.logo ? (
        <div className="ml-auto shrink-0 text-muted-foreground opacity-80 [&_svg]:h-5 [&_svg]:w-auto">
          <activeBase.meta.logo aria-label={`${activeBase.title} logo`} />
        </div>
      ) : null}
    </div>
  );
};
