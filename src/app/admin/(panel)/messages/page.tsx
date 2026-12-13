import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Notice, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Messages" };

const TABS = [
  ["inbox", "Inbox"],
  ["archived", "Archived"],
] as const;

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const { db } = await requireAdmin();
  const q = await searchParams;
  const tab = q.tab === "archived" ? "archived" : "inbox";
  let query = db.from("contact_messages").select("id, name, email, project_type, message, status, attachment_path, unverified, created_at").order("created_at", { ascending: false }).limit(300);
  query = tab === "archived" ? query.eq("status", "archived") : query.neq("status", "archived");
  const { data } = await query;
  const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Riga" });
  return (
    <>
      <PageHeader title="Messages" sub="Commission enquiries from the About page form." />
      <nav className="mb-4 flex gap-2" aria-label="Folders">
        {TABS.map(([k, label]) => (
          <Link key={k} href={k === "inbox" ? "/admin/messages" : "/admin/messages?tab=archived"} aria-current={tab === k ? "page" : undefined} className="rounded-full border border-soot/15 px-3 py-1.5 text-[13px] aria-[current=page]:bg-soot aria-[current=page]:text-paper">
            {label}
          </Link>
        ))}
      </nav>
      {data?.length ? (
        <ul className="divide-y divide-soot/10 rounded-2xl border border-soot/10 bg-white">
          {data.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/messages/${m.id}`} className="grid gap-1 px-4 py-3 hover:bg-paper sm:grid-cols-[220px_1fr_auto] sm:items-center sm:gap-4">
                <span className={`truncate text-[15px] ${m.status === "new" ? "font-semibold" : ""}`}>{m.name}</span>
                <span className="truncate text-[14px] text-ink-2">
                  <span className="text-ink-3">{m.project_type} · </span>
                  {m.message.slice(0, 140)}
                </span>
                <span className="flex items-center gap-2 text-[12px] text-ink-3">
                  {m.attachment_path && <span title="Has attachment">📎</span>}
                  {m.unverified && <Badge tone="sun">unverified</Badge>}
                  {m.status === "new" && <Badge tone="red">new</Badge>}
                  {fmt.format(new Date(m.created_at))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Notice>Nothing here.</Notice>
      )}
    </>
  );
}
