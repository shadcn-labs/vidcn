import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";

import { PageTransition } from "@/components/page-transition";
import { SkinShowcase } from "@/components/skin-showcase";
import { ROUTES } from "@/constants/routes";
import registry from "@/registry.json";
import { BreadcrumbJsonLd } from "@/seo/json-ld";

const skins = registry.items.map((item) => ({
  author: item.meta.credit,
  description: item.description,
  framework: item.meta.framework,
  name: item.name,
  title: item.title,
}));

export const dynamic = "force-static";
export const revalidate = false;

export default function IndexPage() {
  return (
    <>
      <BreadcrumbJsonLd items={[{ name: "Home", path: ROUTES.HOME }]} />
      <PageTransition>
        <section className="container-wrapper">
          <div className="container py-12 sm:py-16 lg:py-20">
            <div className="mb-10 max-w-3xl sm:mb-12">
              <p className="mb-5 flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                <span className="size-2 rounded-full bg-[#eb653d]" />
                Video.js v10 · Skin registry
              </p>
              <h1 className="max-w-3xl text-balance text-5xl leading-[0.98] font-semibold tracking-[-0.065em] sm:text-7xl lg:text-8xl">
                Give video a point of view.
              </h1>
              <p className="mt-5 max-w-lg text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                VideoCN is a collection of community-built Video.js skins. Play
                them here, then install the editable source with shadcn.
              </p>
            </div>

            <SkinShowcase skins={skins} />

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium">
              <Link
                className="inline-flex items-center gap-2 underline-offset-4 hover:underline"
                href={ROUTES.DOCS_SKINS}
              >
                <ArrowDownRightIcon className="size-4" /> Browse all skins
              </Link>
              <Link
                className="inline-flex items-center gap-2 text-muted-foreground underline-offset-4 hover:underline"
                href={ROUTES.DOCS_INSTALLATION}
              >
                Installation guide <ArrowUpRightIcon className="size-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </PageTransition>
    </>
  );
}
