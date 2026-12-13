"use server";

import { updateTag } from "next/cache";
import { adminForAction, logActivity } from "@/lib/admin/auth";
import { readLocalized } from "@/lib/admin/l10n";
import { createMedia, removeFiles, replaceMedia } from "@/lib/admin/media";
import { TAGS } from "@/lib/data/public";

export type MediaResult = { ok: boolean; error?: string; id?: string };

const refresh = () => {
  updateTag(TAGS.artworks);
  updateTag(TAGS.posts);
  updateTag(TAGS.taxonomy);
};

export async function uploadMedia(form: FormData): Promise<MediaResult> {
  try {
    const ctx = await adminForAction();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "No file" };
    const id = await createMedia(ctx, file, readLocalized(form, "alt"));
    await logActivity(ctx, "uploaded", "media", id, file.name);
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload failed" };
  }
}

export async function saveAlt(id: string, alt: { lv?: string; en?: string }): Promise<MediaResult> {
  const ctx = await adminForAction();
  const clean = Object.fromEntries(Object.entries(alt).map(([k, v]) => [k, String(v ?? "").trim().slice(0, 400)]).filter(([, v]) => v));
  const { error } = await ctx.db.from("media_assets").update({ alt: clean }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function replaceFile(id: string, form: FormData): Promise<MediaResult> {
  try {
    const ctx = await adminForAction();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "No file" };
    await replaceMedia(ctx, id, file);
    await logActivity(ctx, "replaced", "media", id, file.name);
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Replace failed" };
  }
}

/** Deletes only assets nothing references (artworks, posts, collections). */
export async function deleteMedia(id: string): Promise<MediaResult> {
  const ctx = await adminForAction();
  const { data: unused } = await ctx.db.rpc("unused_media_ids");
  if (!(unused as string[] | null)?.includes(id)) return { ok: false, error: "Still used by an artwork, post or collection. Remove it there first." };
  const { data: row } = await ctx.db.from("media_assets").select("bucket, path, widths, original_path").eq("id", id).single();
  const { error } = await ctx.db.from("media_assets").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  if (row) await removeFiles(ctx, row);
  await logActivity(ctx, "deleted", "media", id);
  return { ok: true };
}
