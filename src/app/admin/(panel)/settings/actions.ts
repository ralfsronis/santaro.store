"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { siteSettings } from "@/content/seed-content";
import { adminForAction, logActivity } from "@/lib/admin/auth";
import { requiredLocalized, slug } from "@/lib/admin/schemas";
import { conforms, snake } from "@/lib/admin/shape";
import { TAGS } from "@/lib/data/public";

export type SaveResult = { ok: true; at: string } | { ok: false; error: string };

const { services: _omit, ...TEMPLATE } = siteSettings;
void _omit;

export async function saveSettings(values: Record<string, unknown>): Promise<SaveResult> {
  const ctx = await adminForAction();
  const err = conforms(values, TEMPLATE);
  if (err) return { ok: false, error: `Not saved — ${err}` };
  for (const url of [values.instagramUrl, values.dmUrl] as string[])
    if (url && !/^https:\/\/[^\s]+$/.test(url)) return { ok: false, error: "Links must start with https://" };
  const email = values.email as string;
  if (email && !z.email().safeParse(email).success) return { ok: false, error: "E-mail address is not valid" };

  const rows = Object.entries(values).map(([key, value]) => ({ key: snake(key), value }));
  const { error } = await ctx.db.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) return { ok: false, error: error.message };
  await logActivity(ctx, "updated", "settings", null, "Site content");
  updateTag(TAGS.settings);
  return { ok: true, at: new Date().toISOString() };
}

const serviceSchema = z.object({
  id: z.uuid().optional(),
  slug,
  title: requiredLocalized(120),
  detail: requiredLocalized(200),
  status: z.enum(["draft", "published"]),
});

export async function saveServices(input: unknown): Promise<SaveResult> {
  const ctx = await adminForAction();
  const parsed = z.array(serviceSchema).max(30).safeParse(input);
  if (!parsed.success) return { ok: false, error: `Not saved — ${parsed.error.issues[0]?.path.join(".")}: ${parsed.error.issues[0]?.message}` };
  const list = parsed.data;
  const slugs = new Set(list.map((s) => s.slug));
  if (slugs.size !== list.length) return { ok: false, error: "Two services share the same slug" };

  const { data: existing } = await ctx.db.from("services").select("id");
  const keep = new Set(list.flatMap((s) => (s.id ? [s.id] : [])));
  const gone = (existing ?? []).map((r) => r.id).filter((id) => !keep.has(id));
  if (gone.length) {
    const { error } = await ctx.db.from("services").delete().in("id", gone);
    if (error) return { ok: false, error: error.message };
  }
  // Two passes so swapping slugs between rows can't trip the unique constraint.
  for (const [i, s] of list.entries()) {
    if (!s.id) continue;
    await ctx.db.from("services").update({ slug: `tmp-${i}-${Date.now()}` }).eq("id", s.id);
  }
  for (const [i, s] of list.entries()) {
    const row = { slug: s.slug, title: s.title, detail: s.detail, status: s.status, sort_order: i };
    const { error } = s.id ? await ctx.db.from("services").update(row).eq("id", s.id) : await ctx.db.from("services").insert(row);
    if (error) return { ok: false, error: error.message };
  }
  await logActivity(ctx, "updated", "services", null, `${list.length} services`);
  updateTag(TAGS.settings);
  return { ok: true, at: new Date().toISOString() };
}
