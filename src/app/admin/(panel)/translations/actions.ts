"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminForAction, logActivity } from "@/lib/admin/auth";
import { TAGS } from "@/lib/data/public";
import { dictionary } from "@/lib/i18n/dictionary";
import type { SaveResult } from "../settings/actions";

const change = z.object({
  key: z.string().refine((k) => Object.hasOwn(dictionary, k), "Unknown key"),
  locale: z.enum(["lv", "en"]),
  value: z.string().max(1000),
});

/** An empty value, or one equal to the built-in text, removes the override. */
export async function saveTranslations(input: unknown): Promise<SaveResult> {
  const ctx = await adminForAction();
  const parsed = z.array(change).max(500).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const upserts: z.infer<typeof change>[] = [];
  for (const c of parsed.data) {
    const builtIn = dictionary[c.key as keyof typeof dictionary][c.locale];
    const value = c.value.trim();
    if (!value || value === builtIn) {
      const { error } = await ctx.db.from("translations").delete().eq("key", c.key).eq("locale", c.locale);
      if (error) return { ok: false, error: error.message };
    } else upserts.push({ ...c, value });
  }
  if (upserts.length) {
    const { error } = await ctx.db.from("translations").upsert(upserts, { onConflict: "key,locale" });
    if (error) return { ok: false, error: error.message };
  }
  await logActivity(ctx, "updated", "translations", null, `${parsed.data.length} strings`);
  updateTag(TAGS.translations);
  return { ok: true, at: new Date().toISOString() };
}
