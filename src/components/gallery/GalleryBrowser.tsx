"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useMemo, useState, ViewTransition } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import { TiltCard } from "@/components/ui/TiltCard";
import { Lightbox } from "./Lightbox";
import { t, type Locale, type Localized } from "@/lib/i18n/config";
import type { GalleryItem } from "./types";
import { play } from "@/lib/sound";
import { Reveal } from "@/components/ui/Reveal";

type Dict = {
  all: string;
  surface: string;
  collection: string;
  year: string;
  exhibition: string;
  grid: string;
  count: string;
  empty: string;
  reset: string;
  open: string;
  available: string;
  sold: string;
  commission: string;
  lightbox: { close: string; prev: string; next: string; details: string; zoom: string };
};

type Facet = { slug: string; name: Localized };

export function GalleryBrowser({
  items,
  categories,
  collections,
  locale,
  dict,
}: {
  items: GalleryItem[];
  categories: Facet[];
  collections: Facet[];
  locale: Locale;
  dict: Dict;
}) {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const surface = search.get("virsma") ?? search.get("surface") ?? "";
  const collection = search.get("kolekcija") ?? search.get("collection") ?? "";
  const year = search.get("gads") ?? search.get("year") ?? "";
  const view = (search.get("skats") ?? search.get("view")) === "grid" ? "grid" : "exhibition";
  const [lightbox, setLightbox] = useState<number | null>(null);

  const keys = locale === "lv" ? { surface: "virsma", collection: "kolekcija", year: "gads", view: "skats" } : { surface: "surface", collection: "collection", year: "year", view: "view" };

  const years = useMemo(() => [...new Set(items.map((i) => i.year).filter(Boolean) as number[])].sort((a, b) => b - a), [items]);

  const filtered = useMemo(
    () =>
      items.filter(
        (i) =>
          (!surface || i.category === surface) &&
          (!collection || i.collections.includes(collection)) &&
          (!year || String(i.year) === year),
      ),
    [items, surface, collection, year],
  );

  const setParam = (key: keyof typeof keys, value: string) => {
    const next = new URLSearchParams(search.toString());
    for (const k of [key, keys[key]]) next.delete(k);
    if (value) next.set(keys[key], value);
    play("tick");
    startTransition(() => {
      router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
    });
  };

  const chip = (active: boolean) =>
    `relative flex h-10 items-center rounded-full border px-4 text-[14px] transition-colors duration-[var(--duration-ui)] ${
      active ? "border-soot bg-soot text-paper" : "border-soot/15 hover:border-soot/40"
    }`;

  const badge = (a: GalleryItem["availability"]) =>
    a ? (
      <span className={`meta rounded-full px-2 py-0.5 ${a === "sold" ? "bg-soot text-paper" : "bg-sun text-soot"}`}>
        {a === "sold" ? dict.sold : a === "available" ? dict.available : dict.commission}
      </span>
    ) : null;

  return (
    <div>
      {/* controls */}
      <div className="sticky top-[var(--chrome-offset,0px)] z-30 transition-[top] duration-300 ease-out -mx-4 border-b border-soot/10 bg-paper/92 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-3">
          {/* one scrollable row on small screens, wraps on large ones */}
          <div className="relative -my-1 flex min-w-0 flex-1 items-center gap-x-6 gap-y-3 overflow-x-auto py-1 [mask-image:linear-gradient(90deg,#000_88%,transparent)] [scrollbar-width:none] xl:flex-wrap xl:overflow-visible xl:[mask-image:none] [&::-webkit-scrollbar]:hidden">
          <fieldset className="flex shrink-0 items-center gap-2">
            <legend className="sr-only">{dict.surface}</legend>
            <button type="button" className={chip(!surface)} aria-pressed={!surface} onClick={() => setParam("surface", "")}>
              {dict.all}
            </button>
            {categories.map((c) => (
              <button key={c.slug} type="button" className={chip(surface === c.slug)} aria-pressed={surface === c.slug} onClick={() => setParam("surface", surface === c.slug ? "" : c.slug)}>
                {t(c.name, locale)}
              </button>
            ))}
          </fieldset>
          {collections.length > 0 && (
            <fieldset className="flex shrink-0 items-center gap-2">
              <legend className="sr-only">{dict.collection}</legend>
              {collections.map((c) => (
                <button key={c.slug} type="button" className={chip(collection === c.slug)} aria-pressed={collection === c.slug} onClick={() => setParam("collection", collection === c.slug ? "" : c.slug)}>
                  {t(c.name, locale)}
                </button>
              ))}
            </fieldset>
          )}
          {years.length > 0 && (
            <label className="flex shrink-0 items-center gap-2 pr-6 text-[14px] xl:pr-0">
              <span className="meta text-ink-3">{dict.year}</span>
              <select value={year} onChange={(e) => setParam("year", e.target.value)} className="h-10 rounded-full border border-soot/15 bg-transparent px-3">
                <option value="">{dict.all}</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <p className="meta hidden tabular-nums text-ink-3 sm:block" aria-live="polite">
              <span key={filtered.length} className="pop-in">
                {filtered.length}
              </span>{" "}
              {dict.count}
            </p>
            <div className="flex rounded-full border border-soot/15 p-1" role="group">
              {(["exhibition", "grid"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setParam("view", v === "grid" ? "grid" : "")}
                  className={`h-8 rounded-full px-3 text-[13px] transition-colors ${view === v ? "bg-soot text-paper" : ""}`}
                >
                  {v === "grid" ? dict.grid : dict.exhibition}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-start gap-4 py-24">
          <p className="text-lg text-ink-2">{dict.empty}</p>
          <button type="button" className={chip(false)} onClick={() => router.replace(pathname, { scroll: false })}>
            {dict.reset}
          </button>
        </div>
      )}

      {view === "grid" ? (
        <ul className="mt-8 columns-2 gap-3 sm:gap-4 md:columns-3 xl:columns-4 3xl:columns-5">
          {filtered.map((item) => (
            <li key={item.slug} className="mb-3 break-inside-avoid sm:mb-4">
              <div className="group relative">
                <button type="button" onClick={() => setLightbox(items.indexOf(item))} className="block w-full cursor-zoom-in rounded-xl" aria-label={`${dict.open}: ${t(item.title, locale)}`}>
                  <ViewTransition name={`art-${item.slug}`} share="morph" default="none">
                    <ArtImage image={item.image} locale={locale} sizes="(min-width:1280px) 25vw, (min-width:768px) 33vw, 50vw" className="rounded-xl" />
                  </ViewTransition>
                </button>
                <Link href={item.href} className="mt-2 flex items-baseline justify-between gap-2 rounded">
                  <span className="text-[15px] font-medium">{t(item.title, locale)}</span>
                  <span className="meta text-ink-3">{item.year ?? ""}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ol className="mt-10 flex flex-col gap-20 sm:gap-28">
          {filtered.map((item, i) => {
            const landscape = item.image.width > item.image.height * 1.15;
            const side = i % 2 === 0;
            const width = landscape ? "md:w-[72%]" : i % 3 === 0 ? "md:w-[46%]" : "md:w-[40%]";
            return (
              <li key={item.slug} className={`flex flex-col gap-4 md:flex-row md:items-end md:gap-10 ${side ? "" : "md:flex-row-reverse"}`}>
                <div className={`w-full ${width}`}>
                  <TiltCard>
                    <button type="button" onClick={() => setLightbox(items.indexOf(item))} className="block w-full cursor-zoom-in" aria-label={`${dict.open}: ${t(item.title, locale)}`}>
                      <ViewTransition name={`art-${item.slug}`} share="morph" default="none">
                        <ArtImage image={item.image} locale={locale} sizes="(min-width:768px) 60vw, 100vw" className="rounded-2xl" priority={i < 2} />
                      </ViewTransition>
                    </button>
                  </TiltCard>
                </div>
                <Reveal className={`flex flex-col gap-3 md:max-w-[340px] md:pb-4 ${side ? "" : "md:items-end md:text-right"}`}>
                  <p className="meta tabular-nums text-ink-3 fade-rise">
                    {String(items.indexOf(item) + 1).padStart(2, "0")} · {item.categoryName ? t(item.categoryName, locale) : ""}
                    {item.year ? ` · ${item.year}` : ""}
                  </p>
                  <h2 className="display text-[clamp(34px,4.6vw,64px)]">
                    <span className="reveal-line">
                      <span>{t(item.title, locale)}</span>
                    </span>
                  </h2>
                  {t(item.caption, locale) && <p className="fade-rise text-[17px] text-ink-2">{t(item.caption, locale)}</p>}
                  <div className={`fade-rise flex items-center gap-3 ${side ? "" : "md:flex-row-reverse"}`}>
                    {badge(item.availability)}
                    <Link href={item.href} className="group inline-flex items-center gap-2 rounded text-[15px] font-medium">
                      <span className="relative">
                        {dict.lightbox.details}
                        <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-right scale-x-0 bg-spray transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover:origin-left group-hover:scale-x-100" />
                      </span>
                      <span aria-hidden className="transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      )}

      {lightbox !== null && (
        <Lightbox
          items={filtered.includes(items[lightbox]) ? filtered : items}
          index={Math.max(0, (filtered.includes(items[lightbox]) ? filtered : items).indexOf(items[lightbox]))}
          locale={locale}
          dict={dict.lightbox}
          onClose={() => setLightbox(null)}
          onIndex={(i) => {
            const list = filtered.includes(items[lightbox]) ? filtered : items;
            setLightbox(items.indexOf(list[i]));
          }}
        />
      )}
    </div>
  );
}
