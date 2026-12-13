import type { Metadata } from "next";
import { TaxonomyEditor } from "@/components/admin/TaxonomyEditor";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Categories & collections" };

const loc = (v: { lv?: string; en?: string } | null) => ({ lv: v?.lv ?? "", en: v?.en ?? "" });

export default async function TaxonomyPage() {
  const { db } = await requireAdmin();
  const [{ data: cats }, { data: cols }, { data: works }, { data: links }] = await Promise.all([
    db.from("categories").select("id, slug, name").order("sort_order"),
    db.from("collections").select("id, slug, name, description, status").order("sort_order"),
    db.from("artworks").select("category_id"),
    db.from("artwork_collections").select("collection_id"),
  ]);
  const count = (list: { [k: string]: unknown }[] | null, key: string, id: string) => (list ?? []).filter((r) => r[key] === id).length;
  return (
    <>
      <PageHeader title="Categories & collections" sub="Order here is the order of the gallery filters." />
      <div className="grid gap-6 2xl:grid-cols-2 2xl:items-start">
        <TaxonomyEditor kind="categories" initial={(cats ?? []).map((c) => ({ id: c.id, key: c.id, slug: c.slug, name: loc(c.name), uses: count(works, "category_id", c.id) }))} />
        <TaxonomyEditor
          kind="collections"
          initial={(cols ?? []).map((c) => ({
            id: c.id,
            key: c.id,
            slug: c.slug,
            name: loc(c.name),
            description: loc(c.description),
            status: c.status as "draft" | "published",
            uses: count(links, "collection_id", c.id),
          }))}
        />
      </div>
    </>
  );
}
