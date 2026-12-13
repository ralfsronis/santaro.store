import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { listMedia } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  const ctx = await requireAdmin();
  const [items, unused] = await Promise.all([listMedia(ctx), ctx.db.rpc("unused_media_ids")]);
  return (
    <>
      <PageHeader title="Media library" sub="Every image keeps its original. Web sizes (AVIF + WebP) are generated automatically." />
      <MediaLibrary items={items} unused={(unused.data as string[] | null) ?? []} />
    </>
  );
}
