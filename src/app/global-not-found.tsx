import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "404 — Killa Rary", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="lv">
      <body className="bg-paper text-soot">
        <main className="flex min-h-[100svh] flex-col items-start justify-end gap-6 px-6 pb-24 sm:px-12">
          <p className="meta text-ink-3">404</p>
          <h1 className="display max-w-[14ch] text-[clamp(48px,10vw,140px)]">Šī siena ir nokrāsota</h1>
          <p className="text-lg text-ink-2">This wall got buffed.</p>
          <Link href="/" className="rounded-lg bg-soot px-5 py-3 text-paper">Uz sākumu / Home</Link>
        </main>
      </body>
    </html>
  );
}
