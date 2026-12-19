import { CodeCollapsibleWrapper } from "@/components/code-collapsible-wrapper";
import { ComponentCode } from "@/components/component-code";
import { highlightCode } from "@/lib/highlight-code";
import { readOptionalRegistryFile } from "@/lib/read-file";
import { cn } from "@/lib/utils";

export const ComponentSource = async ({
  path: filePath,
  title,
  collapsible = true,
  className,
  language,
}: {
  path: string;
  title?: string;
  collapsible?: boolean;
  className?: string;
  language?: string;
}) => {
  const code = await readOptionalRegistryFile(filePath);
  if (!code) {
    return null;
  }

  const lang = language ?? title?.split(".").pop() ?? "tsx";
  const highlightedCode = await highlightCode(code, lang);

  if (!collapsible) {
    return (
      <div className={cn("relative", className)}>
        <ComponentCode
          code={code}
          highlightedCode={highlightedCode}
          language={lang}
          title={title}
        />
      </div>
    );
  }

  return (
    <CodeCollapsibleWrapper
      className={className}
      navTriggerClassName={cn(!title && "top-3")}
    >
      <ComponentCode
        code={code}
        highlightedCode={highlightedCode}
        language={lang}
        title={title}
      />
    </CodeCollapsibleWrapper>
  );
};
