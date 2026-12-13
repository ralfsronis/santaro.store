import type { Metadata } from "next";
import { Suspense } from "react";
import { GalleryBrowser } from "@/components/gallery/GalleryBrowser";
import { CardStack } from "@/components/gallery/CardStack";
import type { GalleryItem } from "@/components/gallery/types";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { getArtworks, getCategories, getCollections, getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, t, type Locale } from "@/lib/i18n/config";
import { breadcrumbSchema, JsonLd, localizedAlternates } from "@/lib/seo";
import { Reveal } from "@/components/ui/Reveal";

export async function generateMetadata({ params }: PageProps<"/[locale]/gallery">): Promise<Metadata> {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const dict = buildDict(locale, await getTranslationOverrides());
  return {
    title: dict["gallery.title"],
    description: dict["gallery.intro"],
    alternates: { canonical: href(locale, "gallery"), languages: localizedAlternates("gallery") },
  };
}

export default async function GalleryPage({ params }: PageProps<"/[locale]/gallery">) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [artworks, categories, collections, overrides, settings] = await Promise.all([
    getArtworks(),
    getCategories(),
    getCollections(),
    getTranslationOverrides(),
    getSettings(),
  ]);
  const d = buildDict(locale, overrides);

  const items: GalleryItem[] = artworks
    .filter((a) => a.images.length > 0)
    .map((a) => ({
      slug: a.slug,
      href: href(locale, "gallery", a.slug),
      title: a.title,
      caption: a.caption,
      year: a.year,
      category: a.category?.slug ?? null,
      categoryName: a.category?.name ?? null,
      collections: a.collections,
      availability: a.availability,
      image: a.images[0],
      imageCount: a.images.length,
    }));

  const collectors = collections.find((c) => c.slug === "collectors");
  const collectorImages = artworks.filter((a) => a.collections.includes("collectors")).map((a) => a.images[0]).filter(Boolean);

  return (
    <>
      <main id="main" className="page-in">
        {/* hero continues the red of the Cherry transition */}
        <section className="bg-spray px-4 pb-10 pt-28 text-soot sm:px-6 sm:pb-14 sm:pt-36">
          <Reveal>
            <p className="meta fade-rise">
              <span className="tabular-nums">{String(items.length).padStart(2, "0")}</span> {d["gallery.count"]} · {settings.artistName}
            </p>
            <h1 className="display mt-3 text-[clamp(64px,16vw,240px)]">
              <span className="reveal-line">
                <span>{d["gallery.title"]}</span>
              </span>
            </h1>
            <div className="mt-6 flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
              <p className="fade-rise max-w-[46ch] text-[18px] leading-snug">{d["gallery.intro"]}</p>
              {collectors && collectorImages.length > 1 && (
                <div className="fade-rise flex items-center gap-6 self-start md:self-auto">
                  <div className="max-w-[220px]">
                    <p className="meta">{t(collectors.name, locale)}</p>
                    <p className="mt-2 text-[15px] leading-snug">{t(collectors.description, locale)}</p>
                  </div>
                  <CardStack
                    images={collectorImages}
                    href={`${href(locale, "gallery")}?${locale === "lv" ? "kolekcija" : "collection"}=collectors`}
                    label={t(collectors.name, locale)}
                    locale={locale}
                  />
                </div>
              )}
            </div>
          </Reveal>
        </section>

        <section className="px-4 pb-24 sm:px-6">
          <Suspense fallback={<GallerySkeleton />}>
            <GalleryBrowser
              items={items}
              categories={categories}
              collections={collections}
              locale={locale}
              dict={{
                all: d["gallery.all"],
                surface: d["gallery.filterCategory"],
                collection: d["gallery.filterCollection"],
                year: d["gallery.filterYear"],
                exhibition: d["gallery.viewExhibition"],
                grid: d["gallery.viewGrid"],
                count: d["gallery.count"],
                empty: d["gallery.empty"],
                reset: d["gallery.reset"],
                open: d["gallery.open"],
                available: d["artwork.available"],
                sold: d["artwork.sold"],
                commission: d["artwork.commission"],
                lightbox: {
                  close: d["lightbox.close"],
                  prev: d["lightbox.prev"],
                  next: d["lightbox.next"],
                  details: d["lightbox.details"],
                  zoom: d["lightbox.zoom"],
                },
              }}
            />
          </Suspense>
          <p className="mt-24">
            <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2 text-[17px] font-medium">
              {d["gallery.archive"]}
              <span aria-hidden className="transition-transform duration-[var(--duration-ui)] group-hover:translate-x-1">
                ↗
              </span>
            </a>
          </p>
        </section>
        <JsonLd
          data={breadcrumbSchema([
            { name: d["nav.home"], url: href(locale, "home") },
            { name: d["gallery.title"], url: href(locale, "gallery") },
          ])}
        />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

function GallerySkeleton() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-paper-3" />
      ))}
    </div>
  );
}
