import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ArtImage } from "@/components/ui/ArtImage";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { getArtwork, getArtworks, getPostsForArtwork, getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, locales, t, type Locale } from "@/lib/i18n/config";
import { absoluteUrl, fallbackUrl } from "@/lib/media";
import { artworkSchema, breadcrumbSchema, JsonLd, localizedAlternates } from "@/lib/seo";
import { Reveal } from "@/components/ui/Reveal";

export async function generateStaticParams() {
  const artworks = await getArtworks();
  return locales.flatMap((locale) => artworks.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/gallery/[slug]">): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const a = await getArtwork(slug);
  if (!a) return {};
  const title = t(a.seoTitle, locale) || t(a.title, locale);
  const description = t(a.seoDescription, locale) || t(a.story, locale) || t(a.description, locale) || t(a.caption, locale) || t(a.images[0]?.alt, locale);
  const img = a.images[0];
  return {
    title,
    description,
    alternates: { canonical: href(locale, "gallery", slug), languages: localizedAlternates("gallery", slug) },
    openGraph: {
      type: "article",
      title,
      description,
      images: img ? [{ url: absoluteUrl(fallbackUrl(img)), width: img.width, height: img.height, alt: t(img.alt, locale) }] : undefined,
    },
  };
}

export default async function ArtworkPage({ params }: PageProps<"/[locale]/gallery/[slug]">) {
  const { locale: l, slug } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [all, settings, overrides] = await Promise.all([getArtworks(), getSettings(), getTranslationOverrides()]);
  const index = all.findIndex((a) => a.slug === slug);
  if (index < 0) notFound();
  const a = all[index];
  const d = buildDict(locale, overrides);
  const posts = await getPostsForArtwork(a.id);

  const prev = all[(index - 1 + all.length) % all.length];
  const next = all[(index + 1) % all.length];
  const related = all.filter((x) => x.slug !== a.slug && x.category?.slug === a.category?.slug).slice(0, 4);
  const [hero, ...more] = a.images;

  const facts: [string, string][] = [
    [d["artwork.category"], a.category ? t(a.category.name, locale) : ""],
    [d["artwork.year"], a.year ? String(a.year) : ""],
    [d["artwork.medium"], t(a.medium, locale)],
    [d["artwork.dimensions"], a.dimensions ?? ""],
    [d["artwork.location"], t(a.location, locale)],
    [
      d["artwork.availability"],
      a.availability === "available" ? d["artwork.available"] : a.availability === "sold" ? d["artwork.sold"] : a.availability === "commission" ? d["artwork.commission"] : "",
    ],
    [
      d["artwork.price"],
      a.priceCents != null
        ? new Intl.NumberFormat(locale === "lv" ? "lv-LV" : "en-GB", { style: "currency", currency: a.currency, maximumFractionDigits: 0 }).format(a.priceCents / 100)
        : t(a.priceNote, locale),
    ],
  ].filter(([, v]) => v) as [string, string][];

  const enquireHref = `${href(locale, "about")}?${locale === "lv" ? "darbs" : "work"}=${encodeURIComponent(a.slug)}#commission`;
  const lead = t(a.description, locale) || t(a.caption, locale);

  return (
    <>
      <main id="main" className="page-in px-4 pb-24 pt-24 sm:px-6 sm:pt-28">
        <nav aria-label="Breadcrumb" className="meta mb-6 text-ink-3">
          <Link href={href(locale, "gallery")} className="group inline-flex items-center gap-2 hover:text-soot">
            <span aria-hidden className="transition-transform duration-[var(--duration-ui)] group-hover:-translate-x-1">
              ←
            </span>
            {d["artwork.back"]}
          </Link>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] lg:gap-16">
          <div className="flex flex-col gap-4">
            {hero && (
              <ViewTransition name={`art-${a.slug}`} share="morph" default="none">
                <ArtImage
                  image={hero}
                  locale={locale}
                  priority
                  sizes="(min-width:1024px) 60vw, 100vw"
                  fit="contain"
                  className="max-h-[86svh] rounded-2xl"
                  style={{ aspectRatio: `${hero.width} / ${hero.height}` }}
                />
              </ViewTransition>
            )}
            {more.length > 0 && (
              <ul className="grid grid-cols-2 gap-4">
                {more.map((img) => (
                  <li key={img.id}>
                    <ArtImage image={img} locale={locale} sizes="(min-width:1024px) 30vw, 50vw" className="rounded-xl" />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Reveal as="article" className="flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
            <header>
              <p className="meta fade-rise text-ink-3">
                {String(index + 1).padStart(2, "0")} / {String(all.length).padStart(2, "0")}
              </p>
              <h1 className="display mt-2 text-[clamp(48px,6.4vw,104px)]">
                <span className="reveal-line">
                  <span>{t(a.title, locale)}</span>
                </span>
              </h1>
              {lead && <p className="fade-rise mt-4 text-[20px] leading-snug text-ink-2">{lead}</p>}
            </header>

            {facts.length > 0 && (
              <dl className="fade-rise grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-soot/10 py-5 text-[15px]">
                {facts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="meta pt-0.5 text-ink-3">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            {t(a.story, locale) && (
              <section className="fade-rise">
                <h2 className="meta text-ink-3">{d["artwork.story"]}</h2>
                <p className="mt-2 text-[17px] leading-relaxed">{t(a.story, locale)}</p>
              </section>
            )}
            {t(a.process, locale) && (
              <section className="fade-rise">
                <h2 className="meta text-ink-3">{d["artwork.process"]}</h2>
                <p className="mt-2 text-[17px] leading-relaxed">{t(a.process, locale)}</p>
              </section>
            )}

            <div className="fade-rise flex flex-wrap gap-3">
              <Link
                href={enquireHref}
                className="group inline-flex h-12 items-center gap-2 rounded-lg bg-soot px-5 text-paper transition-colors duration-[var(--duration-ui)] hover:bg-spray hover:text-soot"
              >
                {a.availability === "sold" ? d["artwork.enquireSold"] : d["artwork.enquire"]}
                <span aria-hidden className="transition-transform duration-[var(--duration-ui)] group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <a href={settings.dmUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-lg border border-soot/20 px-5 transition-colors hover:border-soot">
                {d["artwork.dm"]}
              </a>
            </div>

            {posts.length > 0 && (
              <section className="fade-rise">
                <h2 className="meta text-ink-3">{d["artwork.journal"]}</h2>
                <ul className="mt-2 flex flex-col gap-1">
                  {posts.map((p) => (
                    <li key={p.id}>
                      <Link href={href(locale, "journal", p.slug)} className="text-[17px] underline decoration-spray decoration-2 underline-offset-4">
                        {t(p.title, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Reveal>
        </div>

        <nav aria-label={`${d["artwork.prev"]} / ${d["artwork.next"]}`} className="mt-20 grid grid-cols-2 gap-4 border-t border-soot/10 pt-6">
          <Link href={href(locale, "gallery", prev.slug)} className="group flex flex-col gap-1">
            <span className="meta text-ink-3">← {d["artwork.prev"]}</span>
            <span className="display text-[clamp(22px,3vw,40px)] transition-colors group-hover:text-spray-ink">{t(prev.title, locale)}</span>
          </Link>
          <Link href={href(locale, "gallery", next.slug)} className="group flex flex-col items-end gap-1 text-right">
            <span className="meta text-ink-3">{d["artwork.next"]} →</span>
            <span className="display text-[clamp(22px,3vw,40px)] transition-colors group-hover:text-spray-ink">{t(next.title, locale)}</span>
          </Link>
        </nav>

        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="display text-[clamp(28px,4vw,56px)]">{d["artwork.related"]}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={href(locale, "gallery", r.slug)} className="group block">
                    <ViewTransition name={`art-${r.slug}`} share="morph" default="none">
                      <ArtImage image={r.images[0]} locale={locale} sizes="(min-width:768px) 25vw, 50vw" className="aspect-[4/5] rounded-xl" fill />
                    </ViewTransition>
                    <span className="mt-2 block text-[15px] font-medium">{t(r.title, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <JsonLd data={artworkSchema(a, settings, locale)} />
        <JsonLd
          data={breadcrumbSchema([
            { name: d["nav.home"], url: href(locale, "home") },
            { name: d["gallery.title"], url: href(locale, "gallery") },
            { name: t(a.title, locale), url: href(locale, "gallery", a.slug) },
          ])}
        />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
