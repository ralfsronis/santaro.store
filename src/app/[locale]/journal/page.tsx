import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { ArtImage } from "@/components/ui/ArtImage";
import { Reveal } from "@/components/ui/Reveal";
import { getPosts, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, t, type Locale } from "@/lib/i18n/config";
import { localizedAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/journal">): Promise<Metadata> {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [d, posts] = [buildDict(locale, await getTranslationOverrides()), await getPosts()];
  return {
    title: d["journal.title"],
    description: d["journal.intro"],
    alternates: { canonical: href(locale, "journal"), languages: localizedAlternates("journal") },
    robots: posts.length ? undefined : { index: false },
  };
}

export default async function JournalPage({ params }: PageProps<"/[locale]/journal">) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [posts, overrides] = await Promise.all([getPosts(), getTranslationOverrides()]);
  const d = buildDict(locale, overrides);
  const fmt = new Intl.DateTimeFormat(locale === "lv" ? "lv-LV" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Riga" });
  const [lead, ...rest] = posts;

  return (
    <>
      <main id="main" className="page-in">
        <section className="px-4 pb-12 pt-28 sm:px-6 sm:pt-36">
          <Reveal>
            <h1 className="display text-[clamp(64px,14vw,220px)]">
              <span className="reveal-line">
                <span>{d["journal.title"]}</span>
              </span>
            </h1>
            <p className="fade-rise mt-4 max-w-[46ch] text-[18px] leading-snug text-ink-2">{d["journal.intro"]}</p>
          </Reveal>
        </section>

        {posts.length === 0 ? (
          <section className="px-4 pb-32 sm:px-6">
            <p className="text-[18px] text-ink-2">{d["journal.empty"]}</p>
            <Link href={href(locale, "gallery")} className="mt-6 inline-block underline underline-offset-4">
              {d["about.toGallery"]} →
            </Link>
          </section>
        ) : (
          <section className="px-4 pb-24 sm:px-6">
            {lead && (
              <Link href={href(locale, "journal", lead.slug)} className="group grid gap-6 border-t border-soot/15 pt-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
                {lead.cover && (
                  <span className="block overflow-hidden rounded-2xl">
                    <ArtImage image={lead.cover} locale={locale} sizes="(min-width: 1024px) 58vw, 100vw" priority className="aspect-[16/10] transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]" fill />
                  </span>
                )}
                <span className="flex flex-col justify-end">
                  <time dateTime={lead.publishedAt} className="meta text-ink-3">
                    {fmt.format(new Date(lead.publishedAt))}
                  </time>
                  <span className="display mt-3 block text-[clamp(36px,5vw,72px)]">{t(lead.title, locale)}</span>
                  <span className="mt-4 block max-w-[48ch] text-[18px] leading-snug text-ink-2">{t(lead.excerpt, locale)}</span>
                  <span className="mt-6 inline-flex items-center gap-2 text-[16px] font-medium">
                    {d["journal.read"]} <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </span>
                </span>
              </Link>
            )}
            {rest.length > 0 && (
              <ul className="mt-16 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <li key={p.id}>
                    <Link href={href(locale, "journal", p.slug)} className="group block">
                      {p.cover && (
                        <span className="block overflow-hidden rounded-2xl">
                          <ArtImage image={p.cover} locale={locale} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3] transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]" fill />
                        </span>
                      )}
                      <time dateTime={p.publishedAt} className="meta mt-4 block text-ink-3">
                        {fmt.format(new Date(p.publishedAt))}
                      </time>
                      <span className="mt-2 block text-[24px] font-medium leading-tight">{t(p.title, locale)}</span>
                      <span className="mt-2 block text-[16px] leading-snug text-ink-2">{t(p.excerpt, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
