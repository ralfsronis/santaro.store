import type { Artwork, Post, SiteSettings } from "@/lib/data/public";
import { href, t, type Locale } from "@/lib/i18n/config";
import { absoluteUrl, fallbackUrl } from "@/lib/media";

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify + escaping "<" keeps the payload inert inside the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function personSchema(s: SiteSettings, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": absoluteUrl("/#artist"),
    name: s.artistName,
    alternateName: `@${s.handle}`,
    jobTitle: locale === "lv" ? "Grafiti mākslinieks" : "Graffiti artist",
    description: t(s.seo.description, locale),
    url: absoluteUrl(href(locale, "home")),
    image: absoluteUrl("/stage/og.jpg"),
    address: { "@type": "PostalAddress", addressLocality: "Rīga", addressCountry: "LV" },
    sameAs: [s.instagramUrl],
  };
}

export function artworkSchema(a: Artwork, s: SiteSettings, locale: Locale) {
  const img = a.images[0];
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: t(a.title, locale),
    url: absoluteUrl(href(locale, "gallery", a.slug)),
    image: img ? absoluteUrl(fallbackUrl(img)) : undefined,
    description: t(a.story, locale) || t(a.description, locale) || t(a.caption, locale) || undefined,
    creator: { "@id": absoluteUrl("/#artist"), "@type": "Person", name: s.artistName },
    dateCreated: a.year ? String(a.year) : undefined,
    artMedium: t(a.medium, locale) || undefined,
    artform: a.category ? t(a.category.name, locale) : undefined,
    ...(a.dimensions ? { size: a.dimensions } : {}),
    inLanguage: locale,
  };
}

export function articleSchema(p: Post, s: SiteSettings, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: t(p.title, locale),
    description: t(p.excerpt, locale) || undefined,
    image: p.cover ? absoluteUrl(fallbackUrl(p.cover)) : undefined,
    datePublished: p.publishedAt,
    dateModified: p.updatedAt,
    author: { "@id": absoluteUrl("/#artist"), "@type": "Person", name: s.artistName },
    mainEntityOfPage: absoluteUrl(href(locale, "journal", p.slug)),
    inLanguage: locale,
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.url) })),
  };
}

export function localizedAlternates(route: "home" | "gallery" | "about" | "journal", slug?: string) {
  return {
    lv: href("lv", route, slug),
    en: href("en", route, slug),
    "x-default": href("lv", route, slug),
  };
}
