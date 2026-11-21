"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { CopyButton } from "@/components/copy-button";
import { SkinPreview } from "@/components/skin-preview";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface SkinSummary {
  author: string;
  description: string;
  framework: string;
  name: string;
  title: string;
}

export const SkinShowcase = ({ skins }: { skins: readonly SkinSummary[] }) => {
  const [selected, setSelected] = useState(0);
  const skin = skins[selected] ?? skins[0];
  const install = () =>
    `npx shadcn@latest add ${window.location.origin}/r/${skin.name}.json`;

  return (
    <section
      aria-label="Featured skins"
      className="overflow-hidden rounded-2xl border bg-card text-card-foreground"
    >
      <div className="flex flex-wrap gap-1 border-b p-2.5 sm:p-3">
        {skins.map((item, index) => (
          <button
            aria-pressed={index === selected}
            className={cn(
              "min-h-10 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:px-4",
              index === selected
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            key={item.name}
            onClick={() => setSelected(index)}
            type="button"
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="grid gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-7 lg:p-7">
        <SkinPreview key={skin.name} skin={skin.name} />
        <div className="flex min-w-0 flex-col items-start justify-center px-2 pb-2 lg:px-0 lg:pb-0">
          <p className="font-mono text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {skin.framework} · Apache-2.0
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            {skin.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">By {skin.author}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {skin.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <CopyButton
              className="gap-2 px-3"
              showTooltip={false}
              value={install}
              variant="outline"
            >
              Copy install
            </CopyButton>
            <Link
              className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium underline-offset-4 hover:underline"
              href={`${ROUTES.DOCS_SKINS}/${skin.name}`}
            >
              View skin <ArrowUpRightIcon className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
