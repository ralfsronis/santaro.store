import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkRead } from "@/components/admin/MarkRead";
import { Badge, Button, Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteMessage, setMessageStatus } from "../actions";

export const metadata: Metadata = { title: "Message" };

export default async function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: m } = await db.from("contact_messages").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  // private bucket: a short-lived link, generated per view
  const file = m.attachment_path ? (await db.storage.from("attachments").createSignedUrl(m.attachment_path, 300)).data?.signedUrl : null;
  const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Riga" });
  const subject = encodeURIComponent(m.locale === "lv" ? "Re: Tavs pieprasījums — Killa Rary" : "Re: Your enquiry — Killa Rary");
  return (
    <>
      {m.status === "new" && <MarkRead id={m.id} />}
      <PageHeader
        title={m.name}
        sub={fmt.format(new Date(m.created_at))}
        actions={
          <Link href="/admin/messages" className="text-[14px] underline underline-offset-4">
            ← Inbox
          </Link>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card>
          {m.unverified && (
            <p className="mb-4 rounded-lg bg-sun/20 px-3 py-2 text-[13px] text-ink-2">
              Sent without JavaScript, so the anti-spam timer could not run. Probably a person with scripts turned off — but check before replying.
            </p>
          )}
          <p className="whitespace-pre-wrap text-[16px] leading-relaxed">{m.message}</p>
        </Card>
        <aside className="grid content-start gap-4">
          <Card>
            <dl className="grid gap-3 text-[14px]">
              <div>
                <dt className="text-[12px] text-ink-3">E-mail</dt>
                <dd className="break-all">{m.email}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Project</dt>
                <dd>{m.project_type}</dd>
              </div>
              {m.budget && (
                <div>
                  <dt className="text-[12px] text-ink-3">Budget</dt>
                  <dd>{m.budget}</dd>
                </div>
              )}
              <div>
                <dt className="text-[12px] text-ink-3">Language</dt>
                <dd>{m.locale.toUpperCase()}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Status</dt>
                <dd>
                  <Badge tone={m.status === "new" ? "red" : "neutral"}>{m.status}</Badge>
                </dd>
              </div>
              {file && (
                <div>
                  <dt className="text-[12px] text-ink-3">Attachment</dt>
                  <dd>
                    <a href={file} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                      Open file ↗
                    </a>{" "}
                    <span className="text-[12px] text-ink-3">(link valid 5 min)</span>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          <a href={`mailto:${m.email}?subject=${subject}`} className="inline-flex h-10 items-center justify-center rounded-lg bg-soot px-4 text-[14px] font-medium text-paper">
            Reply by e-mail
          </a>
          <form action={setMessageStatus.bind(null, m.id, m.status === "archived" ? "read" : "archived")}>
            <Button tone="ghost" type="submit" className="w-full">
              {m.status === "archived" ? "Move to inbox" : "Archive"}
            </Button>
          </form>
          <form action={deleteMessage.bind(null, m.id)}>
            <Button tone="danger" type="submit" className="w-full">
              Delete permanently
            </Button>
          </form>
        </aside>
      </div>
    </>
  );
}
