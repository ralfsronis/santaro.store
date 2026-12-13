import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listMedia } from "@/lib/admin/queries";
import { href } from "@/lib/i18n/config";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params }: PageProps<"/admin/journal/[id]">) {
  const ctx = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: p }, media, { data: arts }] = await Promise.all([
    ctx.db.from("blog_posts").select("*, links:blog_post_artworks(artwork_id)").eq("id", id).maybeSingle(),
    listMedia(ctx),
    ctx.db.from("artworks").select("id, title").order("sort_order"),
  ]);
  if (!p) notFound();
  return (
    <>
      <PageHeader
        title={p.title?.lv || p.title?.en || "Untitled"}
        actions={
          <Link href="/admin/journal" className="text-[14px] underline underline-offset-4">
            ← All posts
          </Link>
        }
      />
      <PostEditor
        id={p.id}
        media={media}
        publicHref={href("lv", "journal", p.slug)}
        artworks={(arts ?? []).map((a) => ({ id: a.id, title: a.title?.lv ?? a.title?.en ?? "" }))}
        initial={{
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          content: p.content ?? {},
          contentHtml: p.content_html ?? {},
          coverId: p.cover_media_id,
          status: p.status,
          publishedAt: p.published_at,
          seoTitle: p.seo_title,
          seoDescription: p.seo_description,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          artworkIds: (p.links ?? []).map((l: any) => l.artwork_id),
        }}
      />
    </>
  );
}
