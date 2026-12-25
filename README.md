# Killa Rary — interactive portfolio

Next.js 16 (App Router, static export, Turbopack) · React 19 · TypeScript · Tailwind 4 ·
Three.js / React Three Fiber. Hosted as static files on Cloudflare: **no server, no database, €0/month.**

- LV at `/`, `/galerija`, `/par-mani`, `/zurnals`; EN at `/en`, `/en/gallery`, `/en/about`, `/en/journal`.
- Home: a glass cherry works as a lens onto the artist's walls with the name painted on them. Click
  **Ienirt / Dive in** and the cherry fills the screen. Without WebGL it falls back to a CSS lens, and
  without JavaScript to a still image with direct links.
- Content is in the repo (`src/content/seed-content.ts`, `content/journal/*.md`). Edit it, push, and it redeploys.

## Local setup

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # static site → out/
npm start              # serves out/ like Cloudflare does (404.html with status 404)
```

The only setting is `NEXT_PUBLIC_SITE_URL` (canonical origin for metadata, sitemap and hreflang); see `.env.example`.

## Deploy

Follow [docs/GO-LIVE.md](docs/GO-LIVE.md): import the repo in Cloudflare Workers & Pages, build
`npm run build`, deploy `npx wrangler deploy` (config in `wrangler.jsonc`), set `NEXT_PUBLIC_SITE_URL`.
Security and cache headers are in `public/_headers`.

Nothing here changes DNS. Pointing killarary.com at the new site is a separate, manual step.

## Scripts

| Script | |
| --- | --- |
| `npm run typecheck` / `npm run lint` / `npm run build` | quality gates |
| `npm run test:e2e` | Playwright suite (`tests/e2e`) against `out/` (run `npm run build` first). `E2E_BASE_URL` tests a deployed copy; `CHROMIUM_PATH` uses a preinstalled Chromium. |
| `npm run images` | rebuilds responsive AVIF/WebP from `assets/source` |

## Notes and known limits

- Source artwork from killarary.com is at most ~900px wide, so the full-screen "inside the lens" view
  looks soft on large screens. Larger originals have to come from the artist.
- Latvian alt texts were written for this build and should be reviewed by the artist.
- There is no contact form; visitors write to the artist through the Instagram DM links.
- Layout checked from 320px to 2560px (`tests/e2e/fallback.spec.ts`).
