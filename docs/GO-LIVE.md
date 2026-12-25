# Going live on Cloudflare (free, no database)

The site is a static export: `npm run build` writes plain HTML, CSS, JS and images to `out/`.
Cloudflare serves those files from its edge. There is no server, no database and nothing to keep
awake, so the free plan covers it indefinitely.

**What it costs:** €0. The Workers free plan allows 100,000 requests a day to Worker scripts. This
project has no Worker script, and requests for static assets are free and unlimited. A custom
domain costs only the domain itself (about €10–15 a year, paid wherever it's registered).

## 1. Connect the repository (once, about 5 minutes, all in the browser)

1. Create a free account at **dash.cloudflare.com** (or sign in).
2. Go to **Workers & Pages → Create → Import a repository**. Connect GitHub and pick
   `ralfsronis/santaro.store`.
3. Build settings:
   | Field | Value |
   | --- | --- |
   | Production branch | the branch you want live (e.g. `main` once this work is merged) |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` (reads `wrangler.jsonc`, which serves `out/`) |
4. Under **Variables and secrets → Build variables** add
   `NEXT_PUBLIC_SITE_URL` = the address the site will live at, for example
   `https://killa-rary.<your-subdomain>.workers.dev` for now, and the real domain later.
5. **Deploy.** The first build takes 2–3 minutes. You get a `*.workers.dev` link.

Every push to the production branch redeploys automatically, and pushes to other branches get
their own preview links.

> **Using Cloudflare Pages instead?** It works the same way: Workers & Pages → Create → Pages →
> connect the repo, set build command `npm run build` and output directory `out`, and add the same
> variable. Pages also reads `public/_headers` (which is copied into `out/`).

## 2. Edit content (no admin panel, edit in GitHub)

All content lives in the repository. Edit on github.com (pencil icon → *Commit changes*), and
Cloudflare redeploys within a few minutes.

| What | Where |
| --- | --- |
| Artworks, titles, stories, services, about texts, prices, links | `src/content/seed-content.ts` |
| Journal posts | `content/journal/<slug>.lv.md` + `<slug>.en.md` (see `content/journal/README.md`) |
| Button labels and UI text (LV/EN) | `src/lib/i18n/dictionary.ts` |
| Images | put the original in `assets/source/`, run `npm run images` locally, commit `public/art/` + `src/content/image-manifest.json` |

A typo or broken syntax makes the build fail, and Cloudflare then **keeps the previous version
online** and shows the error in the deploy log. A bad edit never takes the site down.

## 3. Custom domain (later, only with explicit approval)

killarary.com currently points at the existing Shopify site. **Nothing in this repo changes that.**
When you decide to switch:

1. Cloudflare → your Worker → **Settings → Domains & Routes → Add → Custom domain**. This needs
   the domain's DNS to be on Cloudflare (it will walk you through moving the nameservers from your
   registrar), and moving them stops the Shopify site answering on that domain.
2. Change `NEXT_PUBLIC_SITE_URL` to `https://killarary.com` and redeploy (sitemap, canonical
   URLs and social cards use it).

## What you give up compared to the earlier database version

- **No admin dashboard.** Content edits are file edits in GitHub (see section 2).
- **No contact form.** Visitors reach the artist through the Instagram DM links (header menu,
  about page, every artwork page).
- **No server-side 404 checks for unpublished items.** A piece is either in the content file or
  it isn't; unknown URLs get the real 404 page with status 404.
