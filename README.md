# Killa Rary — interactive portfolio

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript · Tailwind 4 ·
Three.js / React Three Fiber · GSAP · Supabase (Postgres, Auth, Storage, RLS) · Zod.

- Public site: LV at `/`, `/galerija`, `/par-mani`, `/zurnals`; EN at `/en/gallery`, `/en/about`, `/en/journal`.
- Admin CMS: `/admin` (artworks, journal, media, messages, categories & collections, site content, UI translations, security).
- Without Supabase env vars the public site runs on the seed content in `src/content/` (read-only demo mode).

## Local setup

```bash
npm install
cp .env.example .env.local          # fill in the values (see below)
npx supabase start                  # local Postgres/Auth/Storage (Docker)
npx supabase db reset               # applies supabase/migrations + seed.sql
npm run admin:create -- --email you@example.com   # prompts for a password (12+ chars, upper, lower, digit)
npm run dev
```

There is no sign-up page. Admin accounts are created only with `npm run admin:create`
(`--invite` sends an invite e-mail instead; `--demote` removes the role). Turn on two-step
sign-in under **Admin → Security** after the first login.

### Environment

| Variable | Where it's used |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical origin for metadata, sitemap, hreflang |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public reads (RLS: published content only), auth |
| `SUPABASE_SECRET_KEY` | server only: contact form inserts, rate limiting, admin script |
| `RATE_LIMIT_SALT` | hashes visitor IPs for rate limits (required in production) |
| `RESEND_API_KEY`, `CONTACT_NOTIFY_TO`, `CONTACT_NOTIFY_FROM` | optional e-mail on new enquiries |

## Deploy (Vercel + hosted Supabase)

1. Create a Supabase project; run `npx supabase link` then `npx supabase db push` (migrations), and
   optionally run `supabase/seed.sql` once for the initial artworks and texts.
2. In Supabase Auth settings: disable public sign-ups, set the site URL, and add
   `https://<domain>/admin/auth/callback` to redirect URLs (password reset / invites).
3. Import the repo in Vercel, set the env vars above, deploy.
4. Run `npm run admin:create` locally against the hosted project (with its keys in `.env.local`).

Nothing here changes DNS; pointing killarary.com at the new deployment is a separate, manual step.

## Scripts

| Script | |
| --- | --- |
| `npm run typecheck` / `npm run lint` / `npm run build` | quality gates |
| `npm run test:e2e` | Playwright suite (`tests/e2e`). Admin and real-submission specs need `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_SUPABASE=1`. Set `CHROMIUM_PATH` to use a preinstalled Chromium. |
| `npm run images` | rebuilds responsive AVIF/WebP from `assets/source` |
| `npm run poster` | re-renders the still image of the 3D scene (fallback + first paint) |
| `npm run db:seed:generate` | regenerates `supabase/seed.sql` from `src/content` |

## Notes and known limits

- Source artwork from killarary.com is at most ~900px wide; larger originals have to come from the artist.
- Latvian alt texts were written for this build and should be reviewed by the artist.
- Unknown artwork/journal slugs return a real 404 via `src/proxy.ts` (published-slug list cached 60s per
  instance; for up to 60s after unpublishing, a URL may serve the not-found page with status 200 + `noindex`).
- Messages sent without JavaScript skip the anti-spam timer; they are kept and flagged "unverified" in the inbox.
- Open layout bug: at 320px the EN About page's commission section overflows (361px wide), and the home
  "Galerija" label touches the right edge. 375–2560px checked clean.
- Self-hosting with `next start`: delete `.next/server/route-cache` when rebuilding in place.
- Lighthouse (local, production build): accessibility/SEO/best-practices 100 on public pages (journal is
  `noindex` while empty); desktop performance 98–100; mobile performance 76–87 on gallery/about/artwork —
  below the 95 target. The home page's 3D scene could not be measured meaningfully here (software WebGL).
