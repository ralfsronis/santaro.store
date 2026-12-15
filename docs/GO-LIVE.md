# Going public — Killa Rary (free setup)

Target setup: **Render** free web service + **Supabase** free project. Everything for
Render is in `render.yaml`; a GitHub Actions schedule (`.github/workflows/keep-warm.yml`)
keeps both awake. Secrets are typed into the Render dashboard, never into chat or the code.
Nothing here touches killarary.com or its DNS: the site first goes live at a
`*.onrender.com` address, and moving the domain is a separate step you decide on.

## Monthly cost

| Item | Cost |
|---|---|
| Render web service, Free | $0 |
| Supabase project, Free (CMS database, image storage, admin login) | $0 |
| GitHub Actions keep-warm schedule (public repository) | $0 |
| Domain killarary.com | already paid, at your registrar |
| **Total** | **$0 / month** |

Check current limits on the providers' pricing pages; they change.

## What "free" costs you instead

| Limit | Effect | What covers it |
|---|---|---|
| Render Free sleeps after 15 min without visitors; waking takes ~1 min | The first visitor after a quiet spell waits | Keep-warm pings every 10 min, 07:00–01:00 Riga time. A visitor in the middle of the night may still wait ~1 min |
| Render gives 750 free hours a month per workspace, shared by all free services | Run out and **all** free services sleep until the 1st | The schedule uses ~520 h. Don't run another always-awake free service in the same Render workspace |
| Supabase Free pauses after ~7 days of low activity | Admin and CMS content stop working until you press *Restore* | The health check reads the database at most every 10 min while the site is awake. If the database stops answering, the workflow fails and GitHub emails you |
| GitHub turns off scheduled workflows after 60 days without commits (public repository) | Keep-warm stops; the site sleeps between visits, and the database can pause a week later | GitHub emails a warning first; *Actions → keep-warm → Enable workflow* |
| Supabase Free: about 500 MB database, 1 GB file storage, limited monthly traffic | Plenty for a portfolio of web-sized images | Upload web-sized images rather than raw camera files |
| Supabase Free has no downloadable backups | A mistake in the CMS can't be rolled back by the provider | Export now and then (*Database → Backups* is paid). The built-in content in the repository remains as a starting point |
| Render Free local disk is wiped on every sleep | Nothing is lost: content lives in Supabase, and the site rebuilds its caches | — |

If the sleeping ever bothers visitors, the cheapest fix is Render **Starter** (~$7/month,
always on); change `plan: free` to `plan: starter` in `render.yaml`, after which you can
switch the keep-warm schedule off.

## Steps (about 45 minutes, once, all in the browser)

### 1. Supabase project (the CMS)
1. supabase.com → **New project**, region **Frankfurt (eu-central-1)**. Save the database
   password in a password manager.
2. **SQL Editor** → paste and run, in this order, each file from `supabase/migrations/`:
   `…0001_schema.sql`, `…0002_rls_storage.sql`, `…0003_admin_relations.sql`,
   `…0004_message_flags.sql`. Then, once, `supabase/seed.sql` (the current artworks and texts).
3. **Authentication → Sign In / Providers**: turn **off** “Allow new users to sign up”.
4. **Project Settings → API keys**: keep the **Project URL**, the **publishable** key and
   the **secret** key for step 2.

You can skip this section for a first look: without Supabase keys the site shows the
built-in content, and only the admin panel and the commission form are switched off.

### 2. Render
1. render.com → sign in with GitHub → **New → Blueprint** → repository
   `ralfsronis/santaro.store`, branch with this file (currently `claude/jolly-newton-mqvon3`).
   The free plan is not charged (Render may still ask for a card to verify the account).
2. Render asks for the three Supabase values; paste them, or leave them empty for now.
3. **Apply**. The first build takes ~5 minutes. The address appears at the top of the
   service, e.g. `https://killa-rary.onrender.com` (Render adds a suffix if the name is taken).
4. Values added or changed later: **killa-rary → Environment → Save, rebuild and deploy**
   (a rebuild is required: the `NEXT_PUBLIC_…` values are built into the pages).

### 3. Supabase links back to the site
**Authentication → URL Configuration**: set *Site URL* to the Render address, and add
`<Render address>/admin/auth/callback` to *Redirect URLs* (password reset and invites).

### 4. Keep-warm schedule
1. GitHub → repository **Settings → Secrets and variables → Actions → Variables → New
   repository variable**: `SITE_URL` = the Render address.
2. Scheduled workflows only run from the repository's **default branch**: merge this
   branch into it, or make it the default (**Settings → General → Default branch**).
3. **Actions → keep-warm → Run workflow** once, to see it go green.

### 5. First administrator (no public sign-up, no default account)
1. Supabase **Authentication → Users → Add user → Create new user**: your email, a strong
   password, *Auto Confirm User* on.
2. **SQL Editor**, with your email in place of the example:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
   (Or, on a computer with Node: `npm run admin:create -- --email you@example.com` with
   the project's keys in `.env.local`.)
3. Open `<Render address>/admin`, sign in, then **Security → enable two-step verification**.

### 6. Check it like a visitor
On your phone: open the address, tap both cherries, open an artwork, send a test enquiry
from **Par mani**. It should appear under **Admin → Messages**.

## Moving killarary.com (later, your decision)
Only when you are happy with the new site, and you accept replacing what killarary.com
shows today:
1. Render **killa-rary → Settings → Custom Domains → Add** `killarary.com` and
   `www.killarary.com`. Render shows the exact DNS records; add them at your registrar.
2. Add `NEXT_PUBLIC_SITE_URL=https://killarary.com` in Render, **Save, rebuild and deploy**.
3. Update the Supabase *Site URL* / *Redirect URLs* (step 3) and the GitHub `SITE_URL` variable.
