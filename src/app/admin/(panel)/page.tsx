import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const { db } = await requireAdmin();
  const count = async (table: string, filter?: [string, string]) => {
    let q = db.from(table).select("id", { count: "exact", head: true });
    if (filter) q = q.eq(filter[0], filter[1]);
    return (await q).count ?? 0;
  };
  const [published, drafts, posts, scheduled, unread, media, activity, latest] = await Promise.all([
    count("artworks", ["status", "published"]),
    count("artworks", ["status", "draft"]),
    count("blog_posts", ["status", "published"]),
    count("blog_posts", ["status", "scheduled"]),
    count("contact_messages", ["status", "new"]),
    count("media_assets"),
    db.from("activity_log").select("id, action, entity, entity_id, summary, created_at").order("created_at", { ascending: false }).limit(12),
    db.from("contact_messages").select("id, name, project_type, created_at, status").order("created_at", { ascending: false }).limit(5),
  ]);
  const stats = [
    { label: "Published artworks", value: published, href: "/admin/artworks" },
    { label: "Artwork drafts", value: drafts, href: "/admin/artworks?status=draft" },
    { label: "Journal posts", value: posts, sub: scheduled ? `${scheduled} scheduled` : undefined, href: "/admin/journal" },
    { label: "New messages", value: unread, href: "/admin/messages" },
    { label: "Media files", value: media, href: "/admin/media" },
  ];
  const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Riga" });

  return (
    <>
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <Link href="/admin/artworks/new" className="inline-flex h-10 items-center rounded-lg bg-soot px-4 text-[14px] font-medium text-paper">
              New artwork
            </Link>
            <Link href="/admin/journal/new" className="inline-flex h-10 items-center rounded-lg border border-soot/15 bg-white px-4 text-[14px] font-medium">
              New post
            </Link>
          </>
        }
      />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="block rounded-2xl border border-soot/10 bg-white p-5 transition-colors hover:border-soot/30">
              <span className="block text-[32px] font-semibold tabular-nums">{s.value}</span>
              <span className="text-[13px] text-ink-3">{s.label}</span>
              {s.sub && <span className="mt-1 block text-[12px] text-ink-3">{s.sub}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Latest messages" actions={<Link href="/admin/messages" className="text-[13px] underline underline-offset-4">All</Link>}>
          {latest.data?.length ? (
            <ul className="divide-y divide-soot/10">
              {latest.data.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/messages/${m.id}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:text-spray-ink">
                    <span className="truncate">
                      {m.name} · <span className="text-ink-3">{m.project_type}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[12px] text-ink-3">
                      {m.status === "new" && <Badge tone="red">new</Badge>}
                      {fmt.format(new Date(m.created_at))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-ink-3">No messages yet.</p>
          )}
        </Card>
        <Card title="Recent activity">
          {activity.data?.length ? (
            <ul className="divide-y divide-soot/10 text-[14px]">
              {activity.data.map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2.5">
                  <span className="truncate">
                    <span className="font-medium">{a.action}</span> {a.entity}
                    {a.summary ? <span className="text-ink-3"> — {a.summary}</span> : null}
                  </span>
                  <span className="shrink-0 text-[12px] text-ink-3">{fmt.format(new Date(a.created_at))}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-ink-3">Changes you make will show up here.</p>
          )}
        </Card>
      </div>
    </>
  );
}
