"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminForAction, logActivity, type AdminContext } from "@/lib/admin/auth";
import { slugify } from "@/lib/admin/l10n";
import { artworkSchema, firstIssue, type ArtworkInput } from "@/lib/admin/schemas";
import { TAGS } from "@/lib/data/public";

export type SaveResult = { ok: boolean; error?: string; savedAt?: string };

async function uniqueSlug(ctx: AdminContext, base: string, exceptId?: string) {
  const root = base || "darbs";
  for (let i = 0; i < 50; i++) {
    const candidate = i ? `${root}-${i + 1}` : root;
    let q = ctx.db.from("artworks").select("id").eq("slug", candidate);
    if (exceptId) q = q.neq("id", exceptId);
    const { data } = await q.maybeSingle();
    if (!data) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function createArtwork(form: FormData) {
  const ctx = await adminForAction();
  const title = String(form.get("title") ?? "").trim().slice(0, 200) || "Bez nosaukuma";
  const { data: last } = await ctx.db.from("artworks").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await ctx.db
    .from("artworks")
    .insert({ slug: await uniqueSlug(ctx, slugify(title)), title: { lv: title }, status: "draft", sort_order: (last?.sort_order ?? 0) + 1 })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await logActivity(ctx, "created", "artwork", data.id, title);
  redirect(`/admin/artworks/${data.id}`);
}

export async function saveArtwork(id: string, input: ArtworkInput): Promise<SaveResult> {
  const ctx = await adminForAction();
  const parsed = artworkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const a = parsed.data;

  const { data: clash } = await ctx.db.from("artworks").select("id").eq("slug", a.slug).neq("id", id).maybeSingle();
  if (clash) return { ok: false, error: "Another artwork already uses this slug." };
  if (a.status === "published" && a.images.length === 0) return { ok: false, error: "Add at least one image before publishing." };

  const { data: current } = await ctx.db.from("artworks").select("published_at").eq("id", id).single();
  const { error } = await ctx.db
    .from("artworks")
    .update({
      slug: a.slug,
      title: a.title,
      caption: a.caption,
      description: a.description,
      story: a.story,
      process: a.process,
      location: a.location,
      medium: a.medium,
      year: a.year,
      dimensions: a.dimensions || null,
      availability: a.availability,
      price_cents: a.priceCents,
      price_note: a.priceNote,
      featured: a.featured,
      status: a.status,
      seo_title: a.seoTitle,
      seo_description: a.seoDescription,
      category_id: a.categoryId,
      published_at: a.status === "published" ? (current?.published_at ?? new Date().toISOString()) : current?.published_at ?? null,
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  // images (in order) + collections, replaced in one transaction
  const rel = await ctx.db.rpc("set_artwork_relations", { p_artwork: id, p_media: a.images.map((im) => im.mediaId), p_collections: a.collectionIds });
  if (rel.error) return { ok: false, error: rel.error.message };

  await logActivity(ctx, a.status === "published" ? "saved (published)" : "saved draft", "artwork", id, a.title.lv ?? a.title.en);
  updateTag(TAGS.artworks);
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function reorderArtworks(ids: string[]): Promise<SaveResult> {
  const ctx = await adminForAction();
  if (!Array.isArray(ids) || ids.length > 2000) return { ok: false, error: "Invalid order" };
  const { error } = await ctx.db.rpc("reorder_rows", { p_table: "artworks", p_ids: ids });
  if (error) return { ok: false, error: error.message };
  await logActivity(ctx, "reordered", "artworks", null, `${ids.length} items`);
  updateTag(TAGS.artworks);
  return { ok: true };
}

export async function deleteArtwork(id: string) {
  const ctx = await adminForAction();
  const { data } = await ctx.db.from("artworks").select("title").eq("id", id).single();
  const { error } = await ctx.db.from("artworks").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logActivity(ctx, "deleted", "artwork", id, data?.title?.lv ?? data?.title?.en);
  updateTag(TAGS.artworks);
  redirect("/admin/artworks");
}
