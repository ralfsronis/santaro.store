import type { Metadata } from "next";
import Link from "next/link";
import { ArtworkList, type ArtworkRow } from "@/components/admin/ArtworkList";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { MEDIA_COLS, toImage } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Artworks" };

export default async function ArtworksPage({ searchParams }: PageProps<"/admin/artworks">) {
  const { db } = await requireAdmin();
  const q = await searchParams;
  const status = q.status === "draft" || q.status === "published" ? q.status : null;
  let query = db
    .from("artworks")
    .select(`id, slug, title, status, availability, featured, year, category:categories(name), images:artwork_images(sort_order, media:media_assets(${MEDIA_COLS}))`)
    .order("sort_order")
    .order("sort_order", { referencedTable: "artwork_images" });
  if (status) query = query.eq("status", status);
  const { data } = await query;
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const rows: ArtworkRow[] = (data ?? []).map((a: any) => ({
    id: a.id,
    slug: a.slug,
    title: a.title?.lv || a.title?.en || "(untitled)",
    status: a.status,
    availability: a.availability,
    featured: a.featured,
    year: a.year,
    category: a.category?.name?.en ?? a.category?.name?.lv ?? null,
    thumb: a.images?.[0]?.media ? toImage(a.images[0].media) : null,
  }));
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const tab = (s: string | null, label: string) => (
    <Link href={s ? `/admin/artworks?status=${s}` : "/admin/artworks"} aria-current={status === s ? "page" : undefined} className="rounded-full border border-soot/15 px-3 py-1.5 text-[13px] aria-[current=page]:bg-soot aria-[current=page]:text-paper">
      {label}
    </Link>
  );
  return (
    <>
      <PageHeader
        title="Artworks"
        sub="Gallery order, availability and everything shown on each artwork page."
        actions={
          <Link href="/admin/artworks/new" className="inline-flex h-10 items-center rounded-lg bg-soot px-4 text-[14px] font-medium text-paper">
            New artwork
          </Link>
        }
      />
      <nav className="mb-4 flex gap-2" aria-label="Filter">
        {tab(null, "All")}
        {tab("published", "Published")}
        {tab("draft", "Drafts")}
      </nav>
      <ArtworkList key={status ?? "all"} rows={rows} canReorder={!status} />
    </>
  );
}
