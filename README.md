<p align="center">
  <img src="./public/android-chrome-192x192.png" width="96" height="96" alt="vidcn logo" />
</p>

<h1 align="center">vidcn</h1>

<p align="center">
  Open-source, customizable <a href="https://videojs.org/">Video.js v10</a> player skins for React and HTML.<br />
  Install editable source with the <a href="https://ui.shadcn.com/docs/registry">shadcn registry</a>. No vidcn runtime required.
</p>

<p align="center">
  <a href="https://github.com/shadcn-labs/vidcn"><img src="https://www.shieldcn.dev/github/stars/shadcn-labs/vidcn.svg?variant=secondary&size=xs&theme=zinc" alt="GitHub Stars" /></a>
  <a href="https://github.com/shadcn-labs/vidcn/actions"><img src="https://www.shieldcn.dev/github/ci/shadcn-labs/vidcn.svg?variant=secondary&size=xs&theme=zinc" alt="CI" /></a>
  <a href="https://discord.gg/N6G36KhYK4"><img src="https://www.shieldcn.dev/discord/online-members/N6G36KhYK4.svg?variant=secondary&size=xs&theme=zinc" alt="Discord Members" /></a>
  <a href="https://x.com/shadcnlabs"><img src="https://www.shieldcn.dev/x/follow/shadcnlabs.svg?variant=branded&size=xs&theme=zinc" alt="Follow Shadcn Labs on X" /></a>
</p>

<p align="center">
  <a href="./content/docs/(root)/index.mdx">Get Started</a> ·
  <a href="./content/docs/(root)/installation.mdx">Installation</a> ·
  <a href="./content/docs/components/index.mdx">Components</a> ·
  <a href="./content/docs/(root)/registry.mdx">Registry</a>
</p>

## Features

- **React and HTML skins** — Compose React controls with Video.js primitives or mount an HTML player from a client entry.
- **Live previews** — Try each player, theme, and mode in the documentation.
- **Editable source** — Own the controls and styles in your project; Video.js handles playback.
- **shadcn CLI or manual install** — Each component page includes both paths and a usage example.

For Default, Neutral, Compat, and Scaffold, use the [official Video.js registry](https://videojs.org/docs/guides/installation/shadcn).

## Try it locally

Run `pnpm install` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). To install Frame from the local registry, set `@vidcn` under `registries` in the consumer project's `components.json` to `http://localhost:3000/r/{name}.json`, then run:

```bash
npx shadcn@latest add @vidcn/frame
```

## Community

Ask questions and share what you've built on [Discord](https://discord.gg/N6G36KhYK4) or in [GitHub Discussions](https://github.com/shadcn-labs/vidcn/discussions).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, registry changes, and pull requests. Use the [issue templates](https://github.com/shadcn-labs/vidcn/issues/new/choose) for bugs and feature requests. By participating, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Report security vulnerabilities privately. See [SECURITY.md](SECURITY.md) for reporting instructions.

## License

The site code is [MIT](LICENSE). The redistributed skins retain their original Apache-2.0 licenses and notices, included in each install. Upstream demo footage, fonts, and unrelated showcase code are not included. vidcn is not affiliated with Video.js, Mux, or Contra.

## Credits

| Skin        | Framework | Creator                          |
| ----------- | --------- | -------------------------------- |
| [Frame]     | React     | Olive Bishop                     |
| [Field]     | HTML      | Zazzy                            |
| [Sightline] | React     | Nguyen Van Hung                  |
| [Tactile]   | HTML      | Dorin Stratan / Promopark Studio |

[Frame]: content/docs/components/frame-skin.mdx
[Field]: content/docs/components/field-skin.mdx
[Sightline]: content/docs/components/sightline-skin.mdx
[Tactile]: content/docs/components/tactile-skin.mdx

## Contributors

[![Contributors](https://contrib.rocks/image?repo=shadcn-labs/vidcn)](https://github.com/shadcn-labs/vidcn/graphs/contributors)
