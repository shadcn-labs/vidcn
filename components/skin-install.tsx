import { CodeBlockCommand } from "@/components/code-block-command";
import { SITE } from "@/constants/site";

export const SkinInstall = ({ name }: { name: string }) => {
  const args = `shadcn@latest add ${SITE.REGISTRY}/r/${name}.json`;

  return (
    <CodeBlockCommand
      __bun__={`bunx ${args}`}
      __npm__={`npx ${args}`}
      __pnpm__={`pnpm dlx ${args}`}
      __yarn__={`yarn dlx ${args}`}
    />
  );
};
