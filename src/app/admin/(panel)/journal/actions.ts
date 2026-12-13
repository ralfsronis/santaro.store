"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminForAction, logActivity, type AdminContext } from "@/lib/admin/auth";
import { slugify } from "@/lib/admin/l10n";
import { firstIssue, postSchema, type PostInput } from "@/lib/admin/schemas";
import { TAGS } from "@/lib/data/public";
import { sanitizePostHtml } from "@/lib/sanitize";

export type PostSaveResult = { ok: boolean; error?: string; savedAt?: string };

async function uniqueSlug(ctx: AdminContext, base: string, exceptId?: string) {
  const root = base || "ieraksts";
  for (let i = 0; i < 50; i++) {
    const candidate = i ? `${root}-${i + 1}` : root;
    let q = ctx.db.from("blog_posts").select("id").eq("slug", candidate);
    if (exceptId) q = q.neq("id", exceptId);
    if (!(await q.maybeSingle()).data) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function createPost(form: FormData) {
  const ctx = await adminForAction();
  const title = String(form.get("title") ?? "").trim().slice(0, 200) || "Jauns ieraksts";
  const { data, error } = await ctx.db
    .from("blog_posts")
    .insert({ slug: await uniqueSlug(ctx, slugify(title)), title: { lv: title }, status: "draft", author_id: ctx.userId })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await logActivity(ctx, "created", "post", data.id, title);
  redirect(`/admin/journal/${data.id}`);
}

export async function savePost(id: string, input: PostInput, opts: { autosave?: boolean } = {}): Promise<PostSaveResult> {
  const ctx = await adminForAction();
  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const p = parsed.data;
  const { data: clash } = await ctx.db.from("blog_posts").select("id").eq("slug", p.slug).neq("id", id).maybeSingle();
  if (clash) return { ok: false, error: "Another post already uses this slug." };
  const { data: before } = await ctx.db.from("blog_posts").select("status").eq("id", id).single();
  if (opts.autosave && before?.status !== "draft") return { ok: false, error: "Autosave only applies to drafts." };

  // HTML is cleaned here, on the server, whatever the editor sent
  const html = Object.fromEntries(
    (["lv", "en"] as const).map((l) => [l, sanitizePostHtml(p.contentHtml[l] ?? "")]).filter(([, v]) => v && v !== "<p></p>"),
  );
  const { error } = await ctx.db
    .from("blog_posts")
    .update({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      content: p.content,
      content_html: html,
      cover_media_id: p.coverId,
      status: p.status,
      published_at: p.publishedAt,
      seo_title: p.seoTitle,
      seo_description: p.seoDescription,
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  const rel = await ctx.db.rpc("set_post_artworks", { p_post: id, p_artworks: p.artworkIds });
  if (rel.error) return { ok: false, error: rel.error.message };

  if (!opts.autosave) await logActivity(ctx, `saved (${p.status})`, "post", id, p.title.lv ?? p.title.en);
  // drafts never reach the public site, so autosaving them doesn't touch the cache
  if (p.status !== "draft" || before?.status !== "draft") updateTag(TAGS.posts);
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function deletePost(id: string) {
  const ctx = await adminForAction();
  const { error } = await ctx.db.from("blog_posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logActivity(ctx, "deleted", "post", id);
  updateTag(TAGS.posts);
  redirect("/admin/journal");
}
