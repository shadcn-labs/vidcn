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
