import { createHash } from "node:crypto";

import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import {
  REGISTRY_NAMESPACE,
  registryInstallCommand,
} from "@/lib/registry-install";

export const SITE_AGENT_SKILL_MD = `# ${SITE.NAME}

## Summary

Help users discover, inspect, and install Video.js v10 components from the ${SITE.NAME} shadcn registry.

## Registry

- Registry JSON: \`${ROUTES.REGISTRY}\`
- Docs: ${ROUTES.DOCS}
- Browse components: ${ROUTES.DOCS_COMPONENTS}

## MCP

This site is a shadcn-compatible registry. For MCP workflows, use the maintained shadcn MCP server documentation: ${LINK.SHADCN_MCP_DOCS}

## Install

Set \`registries.${REGISTRY_NAMESPACE}\` in \`components.json\` to \`${SITE.REGISTRY}/r/{name}.json\` before installing.

\`\`\`bash
${registryInstallCommand("frame")}
\`\`\`

Prefer following the on-site installation guide: ${ROUTES.DOCS_INSTALLATION}
`;

export const siteAgentSkillDigest = (): string => {
  const hex = createHash("sha256")
    .update(SITE_AGENT_SKILL_MD, "utf-8")
    .digest("hex");

  return `sha256:${hex}`;
};
