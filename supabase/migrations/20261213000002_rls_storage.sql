-- Row Level Security: anonymous visitors read published content only;
-- only administrators (profiles.role = 'admin', AAL2 when MFA is enrolled) write.

alter table public.profiles enable row level security;
alter table public.media_assets enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.tags enable row level security;
alter table public.artworks enable row level security;
alter table public.artwork_images enable row level security;
alter table public.artwork_collections enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_post_artworks enable row level security;
alter table public.post_tags enable row level security;
alter table public.services enable row level security;
alter table public.site_settings enable row level security;
alter table public.translations enable row level security;
alter table public.contact_messages enable row level security;
alter table public.activity_log enable row level security;
alter table public.rate_limits enable row level security;

-- profiles: read own row; admins read all. Nobody changes a role through the API.
create policy "profiles: read own" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own name" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- public read
create policy "media: public read" on public.media_assets for select to anon, authenticated using (true);
create policy "categories: public read" on public.categories for select to anon, authenticated using (true);
create policy "tags: public read" on public.tags for select to anon, authenticated using (true);
create policy "collections: public read" on public.collections for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));
create policy "artworks: public read" on public.artworks for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));
create policy "artwork_images: public read" on public.artwork_images for select to anon, authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_id and (a.status = 'published' or (select public.is_admin()))));
create policy "artwork_collections: public read" on public.artwork_collections for select to anon, authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_id and (a.status = 'published' or (select public.is_admin()))));
create policy "blog_posts: public read" on public.blog_posts for select to anon, authenticated
  using (public.post_is_visible(blog_posts) or (select public.is_admin()));
create policy "blog_post_artworks: public read" on public.blog_post_artworks for select to anon, authenticated
  using (exists (select 1 from public.blog_posts p where p.id = post_id and (public.post_is_visible(p) or (select public.is_admin()))));
create policy "post_tags: public read" on public.post_tags for select to anon, authenticated
  using (exists (select 1 from public.blog_posts p where p.id = post_id and (public.post_is_visible(p) or (select public.is_admin()))));
create policy "services: public read" on public.services for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));
create policy "site_settings: public read" on public.site_settings for select to anon, authenticated using (true);
create policy "translations: public read" on public.translations for select to anon, authenticated using (true);

-- admin write (one policy per command keeps intent explicit)
do $$
declare t text;
begin
  foreach t in array array[
    'media_assets','categories','collections','tags','artworks','artwork_images','artwork_collections',
    'blog_posts','blog_post_artworks','post_tags','services','site_settings','translations'
  ] loop
    execute format('create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "%1$s: admin update" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- inbox + activity: admin only. Inserts into contact_messages happen server-side with the service role
-- after validation, spam checks and rate limiting, so there is deliberately no anon insert policy.
create policy "contact_messages: admin read" on public.contact_messages for select to authenticated using ((select public.is_admin()));
create policy "contact_messages: admin update" on public.contact_messages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "contact_messages: admin delete" on public.contact_messages for delete to authenticated using ((select public.is_admin()));
create policy "activity_log: admin read" on public.activity_log for select to authenticated using ((select public.is_admin()));
create policy "activity_log: admin insert" on public.activity_log for insert to authenticated
  with check ((select public.is_admin()) and actor_id = (select auth.uid()));
-- rate_limits: no policies → only security-definer functions / service role touch it.

-- ───────────────────────────── storage ─────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 26214400, array['image/avif', 'image/webp', 'image/jpeg', 'image/png']),
  ('originals', 'originals', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/tiff']),
  ('attachments', 'attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "media bucket: public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'media');
create policy "media bucket: admin write" on storage.objects for insert to authenticated
  with check (bucket_id in ('media', 'originals') and (select public.is_admin()));
create policy "media bucket: admin update" on storage.objects for update to authenticated
  using (bucket_id in ('media', 'originals') and (select public.is_admin()));
create policy "media bucket: admin delete" on storage.objects for delete to authenticated
  using (bucket_id in ('media', 'originals', 'attachments') and (select public.is_admin()));
create policy "private buckets: admin read" on storage.objects for select to authenticated
  using (bucket_id in ('originals', 'attachments') and (select public.is_admin()));
