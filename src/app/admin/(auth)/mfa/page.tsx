import type { Metadata } from "next";
import { Suspense } from "react";
import { MfaForm } from "@/components/admin/AuthForms";

export const metadata: Metadata = { title: "Verify" };

export default function MfaPage({ searchParams }: PageProps<"/admin/mfa">) {
  return (
    <MfaForm
      params={
        <Suspense fallback={null}>
          <Params searchParams={searchParams} />
        </Suspense>
      }
    />
  );
}

async function Params({ searchParams }: { searchParams: PageProps<"/admin/mfa">["searchParams"] }) {
  const q = await searchParams;
  return typeof q.next === "string" ? <input type="hidden" name="next" value={q.next} /> : null;
}
