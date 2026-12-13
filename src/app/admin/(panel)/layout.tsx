import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin/auth";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Guarded>{children}</Guarded>
    </Suspense>
  );
}

async function Guarded({ children }: { children: React.ReactNode }) {
  const ctx = await requireAdmin();
  const { count } = await ctx.db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new");
  return (
    <div className="flex min-h-[100svh] flex-col lg:flex-row">
      <AdminNav email={ctx.email} unread={count ?? 0} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <Suspense fallback={<p className="text-ink-3">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex min-h-[100svh]" aria-busy="true">
      <div className="hidden w-64 bg-soot lg:block" />
      <div className="flex-1 p-8">
        <div className="h-8 w-48 rounded bg-paper-3" />
      </div>
    </div>
  );
}
