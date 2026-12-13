-- Killa Rary — core schema
-- Localised text is stored as jsonb {"lv": "...", "en": "..."}; LV is the default locale.

create extension if not exists pg_trgm with schema extensions;

-- ───────────────────────────── helpers ─────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create or replace function public.is_localized(v jsonb)
returns boolean language sql immutable as $$
  select v is null or (jsonb_typeof(v) = 'object'
    and (v - 'lv' - 'en') = '{}'::jsonb
    and (not v ? 'lv' or jsonb_typeof(v->'lv') = 'string')
    and (not v ? 'en' or jsonb_typeof(v->'en') = 'string'))
$$;

-- ───────────────────────────── profiles ─────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- New auth users get a profile with NO privileges. Admin role is assigned explicitly
-- (scripts/create-admin.ts or SQL by the database owner).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check. If the admin has a verified MFA factor, the session must be AAL2.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
  and (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid()) and f.status = 'verified'
    )
  )
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ───────────────────────────── media ─────────────────────────────
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  -- 'static' = shipped in /public (imported originals), 'media' = Supabase Storage bucket
  bucket text not null default 'media' check (bucket in ('static', 'media')),
  path text not null,                 -- base path without size/extension, e.g. "2026/12/abc"
  original_path text,                 -- path of the untouched upload in the private "originals" bucket
  mime text not null default 'image/jpeg',
  width int not null check (width > 0),
  height int not null check (height > 0),
  bytes bigint,
  color text check (color ~ '^#[0-9a-f]{6}$'),
  blur text,                          -- tiny data-URI placeholder
  widths int[] not null default '{}', -- available derivative widths (avif + webp each)
  alt jsonb not null default '{}' check (public.is_localized(alt)),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket, path)
);
create trigger media_assets_updated_at before update on public.media_assets
  for each row execute function public.set_updated_at();

-- ───────────────────────────── taxonomy ─────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name jsonb not null default '{}' check (public.is_localized(name)),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name jsonb not null default '{}' check (public.is_localized(name)),
  description jsonb not null default '{}' check (public.is_localized(description)),
  cover_media_id uuid references public.media_assets (id) on delete set null,
  status text not null default 'published' check (status in ('draft', 'published')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger collections_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name jsonb not null default '{}' check (public.is_localized(name)),
  created_at timestamptz not null default now()
);

-- ───────────────────────────── artworks ─────────────────────────────
create table public.artworks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid references public.categories (id) on delete set null,
  title jsonb not null default '{}' check (public.is_localized(title)),
  caption jsonb not null default '{}' check (public.is_localized(caption)),
  description jsonb not null default '{}' check (public.is_localized(description)),
  story jsonb not null default '{}' check (public.is_localized(story)),
  process jsonb not null default '{}' check (public.is_localized(process)),
  location jsonb not null default '{}' check (public.is_localized(location)),
  medium jsonb not null default '{}' check (public.is_localized(medium)),
  year int check (year between 1990 and 2100),
  dimensions text,
  availability text check (availability in ('available', 'sold', 'commission')),
  price_cents int check (price_cents >= 0),
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  price_note jsonb not null default '{}' check (public.is_localized(price_note)),
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order int not null default 0,
  seo_title jsonb not null default '{}' check (public.is_localized(seo_title)),
  seo_description jsonb not null default '{}' check (public.is_localized(seo_description)),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger artworks_updated_at before update on public.artworks
  for each row execute function public.set_updated_at();
create index artworks_public_idx on public.artworks (status, sort_order);
create index artworks_category_idx on public.artworks (category_id);
create index artworks_featured_idx on public.artworks (featured) where featured;

create table public.artwork_images (
  id uuid primary key default gen_random_uuid(),
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  media_id uuid not null references public.media_assets (id) on delete restrict,
  caption jsonb not null default '{}' check (public.is_localized(caption)),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (artwork_id, media_id)
);
create index artwork_images_artwork_idx on public.artwork_images (artwork_id, sort_order);
create index artwork_images_media_idx on public.artwork_images (media_id);

create table public.artwork_collections (
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  sort_order int not null default 0,
  primary key (artwork_id, collection_id)
);
create index artwork_collections_collection_idx on public.artwork_collections (collection_id, sort_order);

-- ───────────────────────────── journal ─────────────────────────────
create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null default '{}' check (public.is_localized(title)),
  excerpt jsonb not null default '{}' check (public.is_localized(excerpt)),
  content jsonb not null default '{}',        -- {"lv": <tiptap doc>, "en": <tiptap doc>}
  content_html jsonb not null default '{}' check (public.is_localized(content_html)), -- sanitised, rendered server-side
  cover_media_id uuid references public.media_assets (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  published_at timestamptz,
  seo_title jsonb not null default '{}' check (public.is_localized(seo_title)),
  seo_description jsonb not null default '{}' check (public.is_localized(seo_description)),
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blog_posts_publish_date check (status = 'draft' or published_at is not null)
);
create trigger blog_posts_updated_at before update on public.blog_posts
  for each row execute function public.set_updated_at();
create index blog_posts_public_idx on public.blog_posts (status, published_at desc);

create table public.blog_post_artworks (
  post_id uuid not null references public.blog_posts (id) on delete cascade,
  artwork_id uuid not null references public.artworks (id) on delete cascade,
  primary key (post_id, artwork_id)
);
create index blog_post_artworks_artwork_idx on public.blog_post_artworks (artwork_id);

create table public.post_tags (
  post_id uuid not null references public.blog_posts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on public.post_tags (tag_id);

-- A post is publicly visible once published, or once its scheduled time has passed.
create or replace function public.post_is_visible(p public.blog_posts)
returns boolean language sql stable as $$
  select p.status in ('published', 'scheduled') and p.published_at is not null and p.published_at <= now()
$$;

-- ───────────────────────────── services / settings / i18n ─────────────────────────────
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null default '{}' check (public.is_localized(title)),
  detail jsonb not null default '{}' check (public.is_localized(detail)),
  sort_order int not null default 0,
  status text not null default 'published' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

create table public.site_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

create table public.translations (
  id uuid primary key default gen_random_uuid(),
  key text not null check (key ~ '^[a-zA-Z0-9_.]+$'),
  locale text not null check (locale in ('lv', 'en')),
  value text not null,
  updated_at timestamptz not null default now(),
  unique (key, locale)
);
create trigger translations_updated_at before update on public.translations
  for each row execute function public.set_updated_at();

-- ───────────────────────────── inbox / activity / rate limits ─────────────────────────────
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  project_type text not null check (project_type in ('mural', 'interior', 'live', 'canvas', 'apparel', 'car', 'masterclass', 'other')),
  message text not null check (char_length(message) between 10 and 5000),
  budget text check (char_length(budget) <= 120),
  attachment_path text,
  locale text not null default 'lv' check (locale in ('lv', 'en')),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  ip_hash text,
  created_at timestamptz not null default now()
);
create index contact_messages_inbox_idx on public.contact_messages (status, created_at desc);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  summary text,
  created_at timestamptz not null default now()
);
create index activity_log_recent_idx on public.activity_log (created_at desc);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 0
);

-- Fixed-window counter. Returns true when the request is allowed.
create or replace function public.rate_limit_hit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

create or replace function public.rate_limit_reset(p_key text)
returns void language sql security definer set search_path = '' as $$
  delete from public.rate_limits where key = p_key
$$;
revoke all on function public.rate_limit_reset(text) from public, anon, authenticated;
grant execute on function public.rate_limit_reset(text) to service_role;

-- Admin-only: media assets not referenced anywhere (safe to delete).
create or replace function public.unused_media_ids()
returns setof uuid language sql stable security invoker as $$
  select m.id from public.media_assets m
  where not exists (select 1 from public.artwork_images ai where ai.media_id = m.id)
    and not exists (select 1 from public.blog_posts bp where bp.cover_media_id = m.id)
    and not exists (select 1 from public.collections c where c.cover_media_id = m.id)
    and not exists (select 1 from public.blog_posts bp where bp.content::text like '%' || m.path || '%')
$$;
