# VideoCN

An independent shadcn registry for community-built [Video.js v10](https://videojs.org/) player skins. Install editable source, not a prebuilt VideoCN runtime.

| Skin                                                            | Framework | Creator                          |
| --------------------------------------------------------------- | --------- | -------------------------------- |
| [Frame](content/docs/skins/frame.mdx)                           | React     | Olive Bishop                     |
| [FIELD](content/docs/skins/field.mdx)                           | HTML      | Zazzy                            |
| [Sightline](content/docs/skins/sightline.mdx)                   | React     | Nguyen Van Hung                  |
| [Tactile — Paper Key](content/docs/skins/tactile-paper-key.mdx) | HTML      | Dorin Stratan / Promopark Studio |

The public [challenge catalog](data/challenge-skins.json) links to original work from the Contra Video.js Skins Design Challenge. A catalog entry without an install link is not a distributable VideoCN port. For the built-in Default, Neutral, Compat, and Scaffold skins, use the [official Video.js registry](https://videojs.org/docs/guides/installation/shadcn).

## Develop and preview

Use Node.js 22 and pnpm 10, matching CI.
The project stays on TypeScript 6 because Next.js 16.4 still calls the TypeScript JavaScript compiler API.

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` for the player showcase or `/docs/skins` for install instructions. From a shadcn-configured consumer project:

```bash
npx shadcn@latest add http://localhost:3000/r/frame.json
```

`registry.json` describes the installable items. Keep each skin's files and attribution together in `registry/skins/<name>/`. `pnpm registry:build` generates `public/r/`; both `pnpm dev` and `pnpm build` run it automatically. Set `SITE_URL` for a non-Vercel production deployment.

## License

VideoCN's site code is [MIT](LICENSE). The redistributed skins retain their original Apache-2.0 licenses and notices, included in each install. Upstream demo footage, fonts, and unrelated showcase code are not included. VideoCN is not affiliated with Video.js, Mux, or Contra.
