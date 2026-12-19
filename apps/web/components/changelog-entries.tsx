import Link from "next/link";

import type { ChangelogIndex } from "@/lib/changelog";
import { mdxComponents } from "@/mdx-components";

export const ChangelogEntries = ({ latest, older }: ChangelogIndex) => (
  <>
    {latest.map(({ data, url }) => {
      const Release = data.body;
      return (
        <article className="mb-12 border-b pb-12" key={url}>
          <h2 className="font-heading text-xl font-semibold tracking-tight">
            <Link className="hover:underline" href={url}>
              {data.title}
            </Link>
          </h2>
          <div className="mt-6 *:first:mt-0">
            <Release components={mdxComponents} />
          </div>
        </article>
      );
    })}
    {older.length > 0 && (
      <section className="mb-24 scroll-mt-24" id="more-updates">
        <h2 className="mb-6 font-heading text-xl font-semibold tracking-tight">
          More Updates
        </h2>
        <div className="grid auto-rows-fr gap-3 sm:grid-cols-2">
          {older.map(({ data, url }) => (
            <Link
              className="flex flex-col gap-1 rounded-xl bg-surface px-4 py-3 text-surface-foreground transition-colors hover:bg-surface/80"
              href={url}
              key={url}
            >
              <span className="text-sm font-medium">{data.title}</span>
              <span className="text-xs text-muted-foreground">
                {data.description}
              </span>
            </Link>
          ))}
        </div>
      </section>
    )}
  </>
);

export const ChangelogLinks = ({ latest, older }: ChangelogIndex) => (
  <nav aria-label="On This Page" className="flex flex-col gap-2 p-4 pt-0">
    <p className="text-xs font-medium text-muted-foreground">On This Page</p>
    {latest.map(({ data, url }) => (
      <Link
        className="text-[0.8rem] text-muted-foreground transition-colors hover:text-foreground"
        href={url}
        key={url}
      >
        {data.title}
      </Link>
    ))}
    {older.length > 0 && (
      <a
        className="text-[0.8rem] text-muted-foreground transition-colors hover:text-foreground"
        href="#more-updates"
      >
        More Updates
      </a>
    )}
  </nav>
);
