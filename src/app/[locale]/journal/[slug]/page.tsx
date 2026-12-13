import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { ArtImage } from "@/components/ui/ArtImage";
import { getArtworks, getPost, getPosts, getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, locales, t, type Locale } from "@/lib/i18n/config";
import { absoluteUrl, fallbackUrl } from "@/lib/media";
import { sanitizePostHtml } from "@/lib/sanitize";
import { articleSchema, breadcrumbSchema, JsonLd, localizedAlternates } from "@/lib/seo";

const PLACEHOLDER = "__none__";

export async function generateStaticParams() {
  const posts = await getPosts();
  // Cache Components needs at least one param to validate the route at build time.
  if (posts.length === 0) return locales.map((locale) => ({ locale, slug: PLACEHOLDER }));
  return locales.flatMap((locale) => posts.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/journal/[slug]">): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  if (slug === PLACEHOLDER) return {};
  const p = await getPost(slug);
  if (!p) return {};
  const title = t(p.seoTitle, locale) || t(p.title, locale);
  const description = t(p.seoDescription, locale) || t(p.excerpt, locale);
  return {
    title,
    description,
    alternates: { canonical: href(locale, "journal", slug), languages: localizedAlternates("journal", slug) },
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: p.publishedAt,
      modifiedTime: p.updatedAt,
      images: p.cover ? [{ url: absoluteUrl(fallbackUrl(p.cover)), width: p.cover.width, height: p.cover.height, alt: t(p.cover.alt, locale) }] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/[locale]/journal/[slug]">) {
  const { locale: l, slug } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  if (slug === PLACEHOLDER) notFound();
  const [post, settings, overrides, artworks] = await Promise.all([getPost(slug), getSettings(), getTranslationOverrides(), getArtworks()]);
  if (!post) notFound();
  const d = buildDict(locale, overrides);
  const html = sanitizePostHtml(t(post.contentHtml, locale));
  const works = artworks.filter((a) => post.artworkSlugs.includes(a.slug));
  const fmt = new Intl.DateTimeFormat(locale === "lv" ? "lv-LV" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Riga" });
  // the entry may exist in only one language: say so instead of showing an empty page
  const missing = !post.contentHtml[locale];

  return (
    <>
      <JsonLd data={articleSchema(post, settings, locale)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: settings.artistName, url: absoluteUrl(href(locale, "home")) },
          { name: d["journal.title"], url: absoluteUrl(href(locale, "journal")) },
          { name: t(post.title, locale), url: absoluteUrl(href(locale, "journal", slug)) },
        ])}
      />
      <main id="main" className="page-in">
        <article className="px-4 pb-24 pt-28 sm:px-6 sm:pt-36">
          <header className="mx-auto max-w-[900px]">
            <Link href={href(locale, "journal")} className="meta text-ink-3 hover:text-soot">
              ← {d["journal.back"]}
            </Link>
            <time dateTime={post.publishedAt} className="meta mt-8 block text-ink-3">
              {fmt.format(new Date(post.publishedAt))}
            </time>
            <h1 className="display mt-3 text-[clamp(44px,7vw,104px)]">{t(post.title, locale)}</h1>
            {t(post.excerpt, locale) && <p className="mt-6 text-[clamp(20px,2vw,26px)] leading-snug text-ink-2">{t(post.excerpt, locale)}</p>}
          </header>
          {post.cover && (
            <div className="mx-auto mt-12 max-w-[1200px] overflow-hidden rounded-2xl">
              <ArtImage image={post.cover} locale={locale} sizes="(min-width: 1248px) 1200px, 100vw" priority />
            </div>
          )}
          <div lang={missing ? (locale === "lv" ? "en" : "lv") : undefined} className="prose-journal mx-auto mt-12 max-w-[68ch]" dangerouslySetInnerHTML={{ __html: html }} />
        </article>

        {works.length > 0 && (
          <section className="border-t border-soot/10 px-4 py-16 sm:px-6" aria-labelledby="works-title">
            <h2 id="works-title" className="meta text-ink-3">
              {d["journal.related"]}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {works.map((a) => (
                <li key={a.slug}>
                  <Link href={href(locale, "gallery", a.slug)} className="group block">
                    <span className="block overflow-hidden rounded-xl">
                      <ArtImage image={a.images[0]} locale={locale} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-square transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]" fill />
                    </span>
                    <span className="mt-3 block text-[17px] font-medium">{t(a.title, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
