import type { Metadata } from "next";
import { MfaCard, PasswordCard } from "@/components/admin/SecurityPanel";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const { db, email, userId } = await requireAdmin();
  const [{ data: factors }, { data: log }] = await Promise.all([
    db.auth.mfa.listFactors(),
    db.from("activity_log").select("action, entity, created_at").eq("actor_id", userId).in("entity", ["password", "mfa"]).order("created_at", { ascending: false }).limit(5),
  ]);
  const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Europe/Riga" });
  const verified = (factors?.totp ?? []).filter((f) => f.status === "verified").map((f) => ({ id: f.id, name: f.friendly_name || "Authenticator", created: fmt.format(new Date(f.created_at)) }));
  return (
    <>
      <PageHeader title="Security" sub={`Signed in as ${email}`} />
      <div className="grid max-w-3xl gap-6">
        <MfaCard factors={verified} />
        <PasswordCard />
        <Card title="Accounts">
          <p className="text-[14px] text-ink-2">
            There is no sign-up page. Admin accounts are created from the command line by someone with server access (<code className="rounded bg-paper-2 px-1">npm run admin:create</code>), and only accounts with the admin role can open this panel. See ADMIN_GUIDE.md.
          </p>
          {!!log?.length && (
            <ul className="mt-4 grid gap-1 text-[13px] text-ink-3">
              {log.map((l, i) => (
                <li key={i}>
                  {fmt.format(new Date(l.created_at))} — {l.entity} {l.action}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
