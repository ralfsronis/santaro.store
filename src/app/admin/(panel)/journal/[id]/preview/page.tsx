import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { sanitizePostHtml } from "@/lib/sanitize";

export const metadata: Metadata = { title: "Preview" };

/** The last saved version, styled like the public post. Only visible to admins. */
export default async function PreviewPage({ params, searchParams }: PageProps<"/admin/journal/[id]/preview">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const q = await searchParams;
  const l = q.l === "en" ? "en" : "lv";
  const { data: p } = await db.from("blog_posts").select("title, excerpt, content_html, status, published_at").eq("id", id).maybeSingle();
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-[900px] rounded-2xl bg-paper px-2 py-6">
      <div className="mb-8 flex flex-wrap items-center gap-3 rounded-lg bg-sun/30 px-4 py-2 text-[13px]">
        <strong>Preview · {l.toUpperCase()}</strong> · status: {p.status}
        <Link href={`?l=${l === "lv" ? "en" : "lv"}`} className="underline underline-offset-4">
          Switch to {l === "lv" ? "EN" : "LV"}
        </Link>
        <Link href={`/admin/journal/${id}`} className="ml-auto underline underline-offset-4">
          ← Back to editor
        </Link>
      </div>
      <h1 className="display text-[clamp(40px,6vw,88px)]">{p.title?.[l] ?? p.title?.lv}</h1>
      {p.excerpt?.[l] && <p className="mt-5 text-[22px] leading-snug text-ink-2">{p.excerpt[l]}</p>}
      <div className="prose-journal mt-10 max-w-[68ch]" dangerouslySetInnerHTML={{ __html: sanitizePostHtml(p.content_html?.[l] ?? "") }} />
    </article>
  );
}
