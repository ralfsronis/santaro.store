"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/admin/(auth)/actions";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/artworks", label: "Artworks" },
  { href: "/admin/journal", label: "Journal" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/taxonomy", label: "Categories & collections" },
  { href: "/admin/settings", label: "Site content" },
  { href: "/admin/translations", label: "UI translations" },
  { href: "/admin/security", label: "Security" },
];

export function AdminNav({ email, unread }: { email: string; unread: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [navPath, setNavPath] = useState(path);
  if (navPath !== path) {
    setNavPath(path); // close the mobile menu on navigation
    setOpen(false);
  }
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-paper/10 bg-soot px-4 py-3 text-paper lg:hidden">
        <span className="display text-[16px]">killa.rary</span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="admin-nav" className="rounded-lg px-3 py-1.5 text-[14px] ring-1 ring-paper/20">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <aside
        id="admin-nav"
        className={`${open ? "block" : "hidden"} z-20 w-full shrink-0 bg-soot text-paper lg:sticky lg:top-0 lg:block lg:h-[100svh] lg:w-64`}
      >
        <div className="flex h-full flex-col p-4">
          <Link href="/admin" className="mb-6 hidden items-center gap-2 px-2 pt-2 lg:flex">
            <span aria-hidden className="block h-8 w-10 bg-spray" style={{ mask: "url(/brand/cherry-mark.svg) center / contain no-repeat", WebkitMask: "url(/brand/cherry-mark.svg) center / contain no-repeat" }} />
            <span className="display text-[16px]">killa.rary</span>
          </Link>
          <nav aria-label="Admin" className="grid gap-0.5">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-[14px] text-paper/75 transition-colors hover:bg-paper/10 hover:text-paper aria-[current=page]:bg-paper aria-[current=page]:text-soot"
              >
                {n.label}
                {n.href === "/admin/messages" && unread > 0 && (
                  <span className="rounded-full bg-spray px-2 text-[12px] font-semibold text-soot">{unread}</span>
                )}
              </Link>
            ))}
          </nav>
          <div className="mt-auto grid gap-2 border-t border-paper/10 pt-4 text-[13px]">
            <a href="/" target="_blank" rel="noopener" className="rounded-lg px-3 py-2 text-paper/75 hover:bg-paper/10 hover:text-paper">
              View site ↗
            </a>
            <p className="truncate px-3 text-paper/50" title={email}>{email}</p>
            <form action={signOut}>
              <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-paper/75 hover:bg-paper/10 hover:text-paper">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
