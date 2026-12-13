"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dictionary } from "@/lib/i18n/dictionary";

export default function NotFound() {
  const pathname = usePathname() || "";
  const locale = pathname === "/en" || pathname.startsWith("/en/") ? "en" : "lv";
  const d = (k: keyof typeof dictionary) => dictionary[k][locale];
  return (
    <main id="main" className="flex min-h-[100svh] flex-col items-start justify-end gap-6 px-6 pb-24 pt-32 sm:px-12">
      <p className="meta text-ink-3">404</p>
      <h1 className="display max-w-[14ch] text-[clamp(48px,10vw,140px)]">{d("notFound.title")}</h1>
      <p className="max-w-md text-lg text-ink-2">{d("notFound.text")}</p>
      <Link href={locale === "en" ? "/en" : "/"} className="rounded-lg bg-soot px-5 py-3 text-paper transition-colors hover:bg-spray hover:text-soot">
        {d("notFound.cta")}
      </Link>
    </main>
  );
}
