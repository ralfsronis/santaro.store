-- Atomic replacement of an artwork's images/collections and a post's linked artworks.
-- SECURITY INVOKER: row-level security still decides (only admins can write these tables).

create or replace function public.set_artwork_relations(p_artwork uuid, p_media uuid[], p_collections uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.artwork_images where artwork_id = p_artwork;
  insert into public.artwork_images (artwork_id, media_id, sort_order)
    select p_artwork, m, i - 1 from unnest(p_media) with ordinality as t(m, i);
  delete from public.artwork_collections where artwork_id = p_artwork;
  insert into public.artwork_collections (artwork_id, collection_id)
    select p_artwork, c from unnest(p_collections) as c;
end $$;

create or replace function public.set_post_artworks(p_post uuid, p_artworks uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.blog_post_artworks where post_id = p_post;
  insert into public.blog_post_artworks (post_id, artwork_id)
    select p_post, a from unnest(p_artworks) as a;
end $$;

-- Bulk reorder in one statement.
create or replace function public.reorder_rows(p_table text, p_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_table not in ('artworks', 'categories', 'collections', 'services') then
    raise exception 'reorder not allowed for %', p_table;
  end if;
  execute format(
    'update public.%I t set sort_order = o.i from unnest($1) with ordinality as o(id, i) where t.id = o.id',
    p_table
  ) using p_ids;
end $$;

revoke all on function public.set_artwork_relations(uuid, uuid[], uuid[]) from public, anon;
revoke all on function public.set_post_artworks(uuid, uuid[]) from public, anon;
revoke all on function public.reorder_rows(text, uuid[]) from public, anon;
grant execute on function public.set_artwork_relations(uuid, uuid[], uuid[]) to authenticated;
grant execute on function public.set_post_artworks(uuid, uuid[]) to authenticated;
grant execute on function public.reorder_rows(text, uuid[]) to authenticated;
