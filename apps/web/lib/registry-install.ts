import { ROUTES } from "@/constants/routes";
import type { PackageManager } from "@/hooks/use-package-manager";

export const REGISTRY_NAMESPACE = "@vidcn";

export const SHADCN_RUNNERS = {
  bun: "bunx --bun",
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
} satisfies Record<PackageManager, string>;

export const registryInstallCommand = (
  name: string,
  packageManager: PackageManager = "npm"
) =>
  `${SHADCN_RUNNERS[packageManager]} shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`;

// Items document at `/docs/components/<base>/<name>`, skins with a `-skin` suffix.
// Names are `<base>/<name>`, except Video.js skins, which keep their original
// short install names (`frame`, `field`, …).
export const registryItemDocsUrl = (item: {
  name: string;
  meta: { base: string; kind: string };
}) => {
  const name = item.name.split("/").at(-1);
  const suffix = item.meta.kind === "skin" ? "-skin" : "";
  return `${ROUTES.DOCS_COMPONENTS}/${item.meta.base}/${name}${suffix}`;
};
