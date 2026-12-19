"use client";

import { CheckIcon, SearchIcon, TerminalIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { ComponentPreview } from "@/components/component-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { registryInstallCommand } from "@/lib/registry-install";
import { cn } from "@/lib/utils";
import registry from "@/registry.json";

// One entry per component: UI SDK items mirror their Video.js twins.
const components = registry.items
  .filter((item) => item.meta.base === "videojs")
  .map((item) => ({
    description: item.description,
    framework: item.meta.framework,
    label: item.title,
    preview: item.name.replace(/^videojs\//, ""),
    slug: item.name,
  }));

export const HomeShowcase = ({ className }: { className?: string }) => {
  const [slug, setSlug] = useState(components[0]?.slug ?? "");
  const [query, setQuery] = useState("");
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  const installCommand = registryInstallCommand(slug);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return components;
    }

    return components.filter(
      (item) =>
        item.label.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.framework.toLowerCase().includes(term)
    );
  }, [query]);

  return (
    <div
      className={cn(
        "bg-card overflow-hidden rounded-xl border text-left shadow-sm",
        className
      )}
    >
      <div className="border-b sm:grid sm:grid-cols-[16rem_1fr] sm:items-stretch sm:gap-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:hidden">
          <span className="text-sm font-medium">Choose component</span>
          <Select value={slug} onValueChange={setSlug}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Choose component" />
            </SelectTrigger>
            <SelectContent>
              {filtered.map((item) => (
                <SelectItem key={item.slug} value={item.slug}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="hidden items-center px-4 py-3 sm:flex sm:border-r">
          <span className="text-sm font-semibold">Components</span>
        </div>
        <div className="hidden items-center justify-end px-4 py-3 sm:flex">
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(installCommand)}
          >
            {isCopied ? <CheckIcon /> : <TerminalIcon />}
            <span className="min-w-0 truncate">{installCommand}</span>
          </Button>
        </div>
      </div>

      <div className="border-b px-4 py-3 sm:hidden">
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start"
          onClick={() => copyToClipboard(installCommand)}
        >
          {isCopied ? <CheckIcon /> : <TerminalIcon />}
          <span className="min-w-0 truncate">{installCommand}</span>
        </Button>
      </div>

      <div className="grid sm:grid-cols-[16rem_1fr]">
        <aside className="hidden flex-col border-b sm:flex sm:min-h-[20rem] sm:border-r sm:border-b-0">
          <div className="p-2.5">
            <div className="relative">
              <SearchIcon className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 pr-16"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search components…"
                value={query}
              />
              {query && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  {filtered.length} result
                  {filtered.length === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-2.5">
            {filtered.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-2 py-1.5">
                <p className="text-sm text-muted-foreground">
                  No components found.
                </p>
              </div>
            ) : (
              filtered.map((item) => (
                <button
                  className={cn(
                    "flex flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors",
                    item.slug === slug
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-muted/60"
                  )}
                  key={item.slug}
                  onClick={() => setSlug(item.slug)}
                  type="button"
                >
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className="text-muted-foreground line-clamp-1 text-xs">
                    {item.framework} · {item.description}
                  </span>
                </button>
              ))
            )}
          </nav>
        </aside>

        <div className="bg-code flex min-h-[20rem] items-center justify-center overflow-hidden p-4">
          <ComponentPreview
            className="w-full"
            key={slug}
            name={
              components.find((item) => item.slug === slug)?.preview ?? slug
            }
          />
        </div>
      </div>
    </div>
  );
};
