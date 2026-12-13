"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminForAction, logActivity } from "@/lib/admin/auth";
import { localized, requiredLocalized, slug } from "@/lib/admin/schemas";
import { TAGS } from "@/lib/data/public";
import type { SaveResult } from "../settings/actions";

const row = z.object({
  id: z.uuid().optional(),
  slug,
  name: requiredLocalized(80),
  description: localized(600).optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export async function saveTaxonomy(kind: "categories" | "collections", input: unknown): Promise<SaveResult> {
  const ctx = await adminForAction();
  if (kind !== "categories" && kind !== "collections") return { ok: false, error: "Unknown list" };
  const parsed = z.array(row).max(60).safeParse(input);
  if (!parsed.success) return { ok: false, error: `Not saved — ${parsed.error.issues[0]?.path.join(".")}: ${parsed.error.issues[0]?.message}` };
  const list = parsed.data;
  if (new Set(list.map((r) => r.slug)).size !== list.length) return { ok: false, error: "Two entries share the same slug" };

  const { data: existing } = await ctx.db.from(kind).select("id");
  const keep = new Set(list.flatMap((r) => (r.id ? [r.id] : [])));
  const gone = (existing ?? []).map((r) => r.id).filter((id) => !keep.has(id));
  if (gone.length) {
    const { error } = await ctx.db.from(kind).delete().in("id", gone);
    if (error) return { ok: false, error: error.message };
  }
  const stamp = Date.now();
  for (const [i, r] of list.entries()) if (r.id) await ctx.db.from(kind).update({ slug: `tmp-${i}-${stamp}` }).eq("id", r.id);
  for (const [i, r] of list.entries()) {
    const data: Record<string, unknown> =
      kind === "categories"
        ? { slug: r.slug, name: r.name, sort_order: i }
        : { slug: r.slug, name: r.name, description: r.description ?? {}, status: r.status ?? "published", sort_order: i };
    const { error } = r.id ? await ctx.db.from(kind).update(data).eq("id", r.id) : await ctx.db.from(kind).insert(data);
    if (error) return { ok: false, error: error.message };
  }
  await logActivity(ctx, "updated", kind, null, `${list.length} ${kind}${gone.length ? `, ${gone.length} removed` : ""}`);
  updateTag(TAGS.taxonomy);
  updateTag(TAGS.artworks);
  return { ok: true, at: new Date().toISOString() };
}
