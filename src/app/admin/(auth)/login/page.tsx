import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/AuthForms";
import { Notice } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  role: "This account has no administrator access.",
  link: "That link is invalid or has expired. Request a new one.",
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <LoginForm
      params={
        <Suspense fallback={null}>
          <Params searchParams={searchParams} />
        </Suspense>
      }
    />
  );
}

async function Params({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const q = await searchParams;
  const notice = typeof q.e === "string" ? NOTICES[q.e] : undefined;
  return (
    <>
      {notice && <Notice>{notice}</Notice>}
      {typeof q.next === "string" && <input type="hidden" name="next" value={q.next} />}
    </>
  );
}
