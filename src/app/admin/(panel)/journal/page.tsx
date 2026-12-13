import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Notice, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalAdmin() {
  const { db } = await requireAdmin();
  const { data } = await db.from("blog_posts").select("id, slug, title, status, published_at, updated_at").order("updated_at", { ascending: false });
  const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Riga" });
  // eslint-disable-next-line react-hooks/purity -- per-request server render (requireAdmin awaits connection())
  const now = Date.now();
  return (
    <>
      <PageHeader
        title="Journal"
        sub="Drafts autosave. Scheduled posts go live on their date (within a few minutes)."
        actions={
          <Link href="/admin/journal/new" className="inline-flex h-10 items-center rounded-lg bg-soot px-4 text-[14px] font-medium text-paper">
            New post
          </Link>
        }
      />
      {data?.length ? (
        <ul className="divide-y divide-soot/10 rounded-2xl border border-soot/10 bg-white">
          {data.map((p) => {
            const live = p.status !== "draft" && p.published_at && new Date(p.published_at).getTime() <= now;
            return (
              <li key={p.id}>
                <Link href={`/admin/journal/${p.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-paper">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">{p.title?.lv || p.title?.en || "(untitled)"}</span>
                    <span className="block text-[12px] text-ink-3">
                      /{p.slug} · edited {fmt.format(new Date(p.updated_at))}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-[12px] text-ink-3">
                    {p.published_at && p.status !== "draft" && fmt.format(new Date(p.published_at))}
                    <Badge tone={live ? "green" : p.status === "draft" ? "sun" : "blue"}>{live ? "live" : p.status}</Badge>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Notice>No posts yet. The Journal link appears on the site once the first post is live.</Notice>
      )}
    </>
  );
}
