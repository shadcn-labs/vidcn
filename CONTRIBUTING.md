# Contributing to vidcn

Thanks for contributing. This guide covers local development, changes to the registry, and opening a pull request.

## Prerequisites

- Node.js 22
- pnpm 10.28.2, matching the [CI setup](.github/actions/setup/action.yml)

## Getting started

```bash
git clone https://github.com/shadcn-labs/vidcn.git
cd vidcn
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000) for the showcase or [localhost:3000/docs/components](http://localhost:3000/docs/components) for component previews, install instructions, and usage examples.

## Building and changing the registry

vidcn is a pnpm + Turborepo monorepo. The docs site and registry live in [`apps/web`](apps/web); root scripts (`pnpm dev`, `pnpm build`, `pnpm registry:build`, `pnpm typecheck`) run through Turborepo. `pnpm build` generates the registry and builds the Next.js site. Set `SITE_URL` to the deployment origin when hosting outside Vercel.

- Change installable source under `apps/web/registry/bases/` and update [`apps/web/registry.json`](apps/web/registry.json) when adding files or dependencies. Preserve relative imports as they will appear in the installed files.
  - `registry/bases/videojs/skins/` holds the original challenge skins and `registry/bases/ui-sdk/skins/` their UI SDK variants (React, same design and options), documented under `content/docs/components/<base>/` with a `-skin` suffix.
  - `registry/bases/videojs/ui/` and `registry/bases/ui-sdk/ui/` hold the same UI components built on Video.js UI and on [UI SDK](https://ui-sdk.dev). Keep both bases in sync: same file names, exports, and props. Items are named `<base>/<name>` with the same install target, and each base has its own docs folder under `content/docs/components/<base>/`, linked by the base switcher.
- Keep the upstream license, attribution, and notices with the source. For new skins, include a link to the original source and verify that its license permits redistribution. Do not bundle demo media or fonts without permission.
- Run `pnpm registry:build` after registry changes. It generates `apps/web/public/r/**/*.json`; don't edit those files by hand.
- In a separate shadcn-configured app, point `@vidcn` at `http://localhost:3000/r/{name}.json` in `components.json` and run the install command from the component page. Update the docs and try the relevant live examples when behavior changes.

## Checks

```bash
pnpm check       # lint and formatting
pnpm typecheck   # TypeScript
pnpm fix         # apply lint and formatting fixes
```

[CI](.github/workflows/ci.yml) runs the build, lint and formatting, and type checks. [Lefthook](lefthook.yml) also runs fixes on eligible staged source files before commit.

Keep [TypeScript](package.json) on version 6 while Next.js 16.4 uses the JavaScript compiler API.

## Before opening a pull request

Search [issues](https://github.com/shadcn-labs/vidcn/issues), [discussions](https://github.com/shadcn-labs/vidcn/discussions), and open pull requests first. Open an issue before sending a change, and comment on it before starting work. For non-trivial changes, agree on a direction in the issue before implementing it.

Keep each PR focused on one problem. Include a concrete use case or reproduction rather than changing public behavior for a hypothetical one. Avoid unrelated refactors and formatting changes.

## Submitting a pull request

1. Fork the repository and create a branch from `main`.
2. Link the issue and describe the problem and what changes for users.
3. Update docs and tests where relevant, and sign off every commit with `git commit -s`.
4. Run the relevant checks and record their results in the PR template. For UI changes, include manual coverage or a screenshot; for registry changes, include the install check.

## Developer Certificate of Origin

Contributions follow the [Developer Certificate of Origin](https://developercertificate.org/). Each commit must have a `Signed-off-by` line that matches the author's name and email. `git commit -s` adds it using your Git identity. To add it to your most recent commit, use `git commit --amend --signoff --no-edit`.

## Reporting issues

Use the [issue templates](https://github.com/shadcn-labs/vidcn/issues/new/choose) for bugs and feature requests. For security issues, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Code of conduct and licensing

Follow the [Code of Conduct](CODE_OF_CONDUCT.md). The site is licensed under [MIT](LICENSE); redistributed skins keep the licenses and attribution bundled with their source.
