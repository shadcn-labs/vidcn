"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/constants/routes";
import entries from "@/data/challenge-skins.json";

const pageSize = 24;
const normalized = entries.map(({ title, author }) =>
  `${title} ${author}`.toLowerCase()
);

export const ChallengeCatalog = () => {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const term = query.toLowerCase().trim();
  const matches = entries.filter((_, index) =>
    normalized[index].includes(term)
  );

  return (
    <div className="not-prose space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium" htmlFor="challenge-search">
          Search by skin or creator
        </label>
        <Input
          id="challenge-search"
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setLimit(pageSize);
          }}
          placeholder="e.g. Anemoia"
          type="search"
          value={query}
        />
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {matches.length === 0
          ? "No matching skins."
          : `Showing ${Math.min(limit, matches.length)} of ${matches.length} entries`}
      </p>
      <ul className="divide-y rounded-lg border">
        {matches.slice(0, limit).map((entry) => (
          <li className="space-y-2 p-4" key={entry.submission}>
            <div>
              <h2 className="font-medium text-foreground">{entry.title}</h2>
              <p className="text-sm text-muted-foreground">{entry.author}</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium [&_a]:underline [&_a]:underline-offset-4">
              {entry.install ? (
                <Link href={`${ROUTES.DOCS_SKINS}/${entry.install}`}>
                  Install on VideoCN
                </Link>
              ) : null}
              <a href={entry.submission}>Original post</a>
              {entry.demo ? <a href={entry.demo}>Creator demo</a> : null}
              {entry.source ? <a href={entry.source}>Source</a> : null}
            </div>
          </li>
        ))}
      </ul>
      {matches.length > limit ? (
        <Button onClick={() => setLimit(limit + pageSize)} variant="outline">
          Show more entries
        </Button>
      ) : null}
    </div>
  );
};
