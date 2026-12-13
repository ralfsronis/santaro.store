import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtworkEditor } from "@/components/admin/ArtworkEditor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listMedia } from "@/lib/admin/queries";
import { href } from "@/lib/i18n/config";

export const metadata: Metadata = { title: "Edit artwork" };

export default async function EditArtworkPage({ params }: PageProps<"/admin/artworks/[id]">) {
  const ctx = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: a }, media, cats, cols] = await Promise.all([
    ctx.db
      .from("artworks")
      .select("*, images:artwork_images(media_id, sort_order), collections:artwork_collections(collection_id)")
      .eq("id", id)
      .order("sort_order", { referencedTable: "artwork_images" })
      .maybeSingle(),
    listMedia(ctx),
    ctx.db.from("categories").select("id, name").order("sort_order"),
    ctx.db.from("collections").select("id, name").order("sort_order"),
  ]);
  if (!a) notFound();
  /* eslint-disable @typescript-eslint/no-explicit-any */
  return (
    <>
      <PageHeader
        title={a.title?.lv || a.title?.en || "Untitled"}
        actions={
          <Link href="/admin/artworks" className="text-[14px] underline underline-offset-4">
            ← All artworks
          </Link>
        }
      />
      <ArtworkEditor
        id={a.id}
        publicHref={href("lv", "gallery", a.slug)}
        media={media}
        categories={cats.data ?? []}
        collections={cols.data ?? []}
        initial={{
          slug: a.slug,
          title: a.title,
          caption: a.caption,
          description: a.description,
          story: a.story,
          process: a.process,
          location: a.location,
          medium: a.medium,
          year: a.year,
          dimensions: a.dimensions,
          availability: a.availability,
          priceCents: a.price_cents,
          priceNote: a.price_note,
          featured: a.featured,
          status: a.status,
          seoTitle: a.seo_title,
          seoDescription: a.seo_description,
          categoryId: a.category_id,
          collectionIds: (a.collections ?? []).map((c: any) => c.collection_id),
          images: (a.images ?? []).map((im: any) => ({ mediaId: im.media_id })),
        }}
      />
    </>
  );
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
