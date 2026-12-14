"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { href, LOCALE_COOKIE, switchLocalePath, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionary";
import { play, setSound, soundSnapshot, subscribeSound } from "@/lib/sound";

type Props = {
  locale: Locale;
  dict: Pick<Dict, "nav.home" | "nav.about" | "nav.gallery" | "nav.journal" | "nav.contact" | "nav.menu" | "nav.close" | "nav.language" | "sound.on" | "sound.off">;
  instagramUrl: string;
  handle: string;
  artistName: string;
  showJournal: boolean;
  year: number;
};

export function SiteChrome({ locale, dict, instagramUrl, handle, artistName, showJournal, year }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const sound = useSyncExternalStore(subscribeSound, soundSnapshot, () => false);
  const button = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const onHome = pathname === href(locale, "home");
  // sections whose hero is dark enough to need light chrome at the top of the page
  const darkHero = pathname === href(locale, "about");

  // close the menu on navigation (adjusting state during render, not in an effect)
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    const t = setTimeout(() => firstLink.current?.focus(), 200);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      clearTimeout(t);
    };
  }, [open]);

  // Header: transparent at the top, solid once scrolled, tucked away while scrolling down.
  // Publishes its offset as --chrome-offset so sticky bars can sit just below it.
  const [bar, setBar] = useState<"top" | "solid" | "hidden">("top");
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const next = y < 40 ? "top" : y > last && y > 240 ? "hidden" : y < last - 4 ? "solid" : null;
      last = y;
      if (next) setBar(next);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);
  useEffect(() => {
    document.documentElement.style.setProperty("--chrome-offset", bar === "hidden" || open ? "0px" : "var(--chrome-h)");
  }, [bar, open]);

  // origin of the morph: centre of the menu button
  const [origin, setOrigin] = useState("calc(100% - 44px) 36px");
  const toggle = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) setOrigin(`${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    play("tick");
    setOpen((o) => !o);
  };

  const links = [
    { href: href(locale, "home"), label: dict["nav.home"] },
    { href: href(locale, "about"), label: dict["nav.about"] },
    { href: href(locale, "gallery"), label: dict["nav.gallery"] },
    ...(showJournal ? [{ href: href(locale, "journal"), label: dict["nav.journal"] }] : []),
    { href: `${href(locale, "about")}#commission`, label: dict["nav.contact"] },
  ];

  const other: Locale = locale === "lv" ? "en" : "lv";
  const switchHref = switchLocalePath(pathname, locale, other);

  return (
    <>
      <header
        data-bar={open ? "top" : bar}
        data-tone={open || (darkHero && bar === "top") ? "light" : "dark"}
        className="chrome group/chrome text-soot data-[tone=light]:text-paper pointer-events-none fixed inset-x-0 top-0 z-[80] flex h-[var(--chrome-h)] items-start justify-between px-4 pt-4 transition-[transform,background-color,box-shadow] duration-300 ease-out sm:px-6 sm:pt-5 data-[bar=hidden]:-translate-y-full data-[bar=solid]:bg-paper/92 data-[bar=solid]:shadow-[0_1px_0_rgb(23_21_18/0.08)] data-[bar=solid]:backdrop-blur-md data-[bar=hidden]:bg-paper/92 motion-reduce:transition-none"
      >
        <Link
          href={href(locale, "home")}
          className="pointer-events-auto flex items-center gap-2 rounded-lg p-1"
          aria-label={`${artistName} — ${dict["nav.home"]}`}
        >
          <span
            aria-hidden
            className="block h-10 w-12 bg-current"
            style={{ mask: "url(/brand/cherry-mark.svg) center / contain no-repeat", WebkitMask: "url(/brand/cherry-mark.svg) center / contain no-repeat" }}
          />
          <span className="display hidden text-[18px] leading-none tracking-normal sm:block">
            killa<span className="text-spray">.</span>rary
          </span>
        </Link>

        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            href={switchHref}
            hrefLang={other}
            lang={other}
            onClick={() => {
              document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
            }}
            className="meta group relative flex h-11 items-center rounded-full px-3"
            aria-label={`${dict["nav.language"]}: ${other === "lv" ? "Latviešu" : "English"}`}
          >
            <span className="text-current opacity-70">{locale.toUpperCase()}</span>
            <span className="mx-1 opacity-30">/</span>
            <span className="relative">
              {other.toUpperCase()}
              <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 bg-spray transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover:scale-x-100" />
            </span>
          </Link>
          <button
            ref={button}
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="site-menu"
            className="relative z-[2] flex h-11 w-11 items-center justify-center rounded-full bg-soot text-paper transition-[transform,background-color,color] group-data-[tone=light]/chrome:bg-paper group-data-[tone=light]/chrome:text-soot duration-[var(--duration-tap)] active:scale-95"
          >
            <span className="sr-only">{open ? dict["nav.close"] : dict["nav.menu"]}</span>
            <span aria-hidden className="relative block h-3 w-5">
              <span className={`absolute left-0 h-[2px] w-5 rounded bg-current transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] ${open ? "top-[5px] rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 top-[5px] h-[2px] w-5 rounded bg-current transition-opacity duration-150 ${open ? "opacity-0" : "opacity-100"}`} />
              <span className={`absolute left-0 h-[2px] w-5 rounded bg-current transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`} />
            </span>
          </button>
        </div>
      </header>

      {/* menu: the button's circle grows into the full overlay */}
      <div
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label={dict["nav.menu"]}
        className="fixed inset-0 z-[79] bg-soot text-paper"
        style={{
          clipPath: open ? `circle(150% at ${origin})` : `circle(0px at ${origin})`,
          transition: "clip-path 620ms var(--ease-in-out)",
          visibility: open ? "visible" : "hidden",
          transitionProperty: "clip-path, visibility",
          transitionDelay: open ? "0ms" : "0ms, 620ms",
        }}
      >
        <nav className="flex h-full flex-col justify-between px-6 pb-8 pt-28 sm:px-12">
          <ol className="flex flex-col gap-1">
            {links.map((l, i) => {
              const current = l.href === pathname;
              return (
                <li key={l.href} className="overflow-hidden">
                  <Link
                    ref={i === 0 ? firstLink : undefined}
                    href={l.href}
                    aria-current={current ? "page" : undefined}
                    tabIndex={open ? 0 : -1}
                    className="group flex items-baseline gap-4 py-1"
                    style={{
                      transform: open ? "translateY(0)" : "translateY(110%)",
                      transition: `transform 640ms var(--ease-out) ${open ? 180 + i * 50 : 0}ms`,
                    }}
                  >
                    <span className="meta w-6 text-fog tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="display text-[clamp(44px,9vw,112px)] max-sm:text-[clamp(28px,9.5vw,44px)] transition-colors duration-[var(--duration-ui)] group-hover:text-spray">
                      {l.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="meta flex flex-wrap items-end justify-between gap-4 text-fog">
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1} className="hover:text-paper">
              Instagram → @{handle}
            </a>
            <span>
              © {year} {artistName}
            </span>
          </div>
        </nav>
      </div>

      {/* bottom-left: sound */}
      <button
        type="button"
        onClick={() => setSound(!sound)}
        aria-pressed={sound}
        className={`chrome meta fixed bottom-4 left-4 z-[60] flex h-11 items-center gap-2 rounded-full px-3 sm:left-6 text-soot ${onHome ? "" : "bg-paper/90 shadow-[0_1px_0_rgb(23_21_18/0.08)] backdrop-blur-md"} ${onHome ? "" : "hidden md:flex"}`}
      >
        <span aria-hidden className="flex h-4 items-end gap-[3px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[3px] rounded-sm bg-current"
              style={{
                height: sound ? undefined : "3px",
                animation: sound ? `eq 900ms ${i * 120}ms var(--ease-in-out) infinite alternate` : "none",
                transition: "height 200ms var(--ease-out)",
              }}
            />
          ))}
        </span>
        <span className="max-sm:sr-only">{sound ? dict["sound.on"] : dict["sound.off"]}</span>
        <style>{`@keyframes eq { from { height: 3px } to { height: 16px } }`}</style>
      </button>

      {/* bottom-right: social / copyright (home only — other pages have a footer) */}
      {onHome && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="meta fixed bottom-4 right-4 z-[60] hidden h-11 items-center rounded-full px-3 sm:right-6 sm:flex"
        >
          @{handle} · © {year}
        </a>
      )}
    </>
  );
}
