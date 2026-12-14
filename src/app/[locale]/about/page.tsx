import type { Metadata } from "next";
import Link from "next/link";
import { CommissionForm } from "@/components/about/CommissionForm";
import { ServiceList } from "@/components/about/ServiceList";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { ArtImage } from "@/components/ui/ArtImage";
import { LoopVideo } from "@/components/ui/LoopVideo";
import { Reveal } from "@/components/ui/Reveal";
import { getArtworks, getCategories, getServices, getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, t, type Locale } from "@/lib/i18n/config";
import { breadcrumbSchema, JsonLd, localizedAlternates, personSchema } from "@/lib/seo";
import { staticImage } from "@/lib/static-images";
import { absoluteUrl } from "@/lib/media";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [s, overrides] = await Promise.all([getSettings(), getTranslationOverrides()]);
  const d = buildDict(locale, overrides);
  return {
    title: d["nav.about"],
    description: t(s.heroTag, locale),
    alternates: { canonical: href(locale, "about"), languages: localizedAlternates("about") },
  };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [s, overrides, services, artworks, categories] = await Promise.all([
    getSettings(),
    getTranslationOverrides(),
    getServices(),
    getArtworks(),
    getCategories(),
  ]);
  const d = buildDict(locale, overrides);

  // the artist in a mask, holding a canvas — the only portrait on the original site
  const portrait = artworks.find((a) => a.slug === "blue-bull")?.images[0] ?? artworks[0]?.images[0];
  const surfaces = categories
    .map((c) => ({ c, art: artworks.find((a) => a.category?.slug === c.slug && a.images[0]) }))
    .filter((x) => x.art);
  const cherryPoster = staticImage("killa-rary-piece-poster", { lv: "Killa Rary ķirsītis", en: "Killa Rary's cherry" });

  const formDict = Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith("form.") || k === "about.dmCta"));
  const artworkTitles = Object.fromEntries(artworks.map((a) => [a.slug, t(a.title, locale)]));

  return (
    <>
      <JsonLd data={personSchema(s, locale)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: s.artistName, url: absoluteUrl(href(locale, "home")) },
          { name: d["nav.about"], url: absoluteUrl(href(locale, "about")) },
        ])}
      />
      <main id="main" className="page-in">
        {/* ── hero: continues the ocean of the Earth cherry ── */}
        <section className="relative overflow-hidden bg-ocean px-4 pb-16 pt-28 text-paper sm:px-6 sm:pb-24 sm:pt-36">
          <div className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:items-end">
            <Reveal>
              <p className="meta fade-rise">{t(s.role, locale)}</p>
              <h1 className="display mt-4 text-[clamp(40px,11vw,184px)]">
                {t(s.aboutTitle, locale)
                  .split(" ")
                  .map((w, i) => (
                    <span key={i} className="reveal-line">
                      <span>{w}</span>
                    </span>
                  ))}
              </h1>
              <p className="fade-rise mt-8 max-w-[30ch] text-[clamp(22px,2.4vw,32px)] leading-[1.15]">{t(s.heroTag, locale)}</p>
              <p className="fade-rise mt-4 max-w-[46ch] text-[18px] leading-snug text-paper/80">{t(s.heroSub, locale)}</p>
            </Reveal>
            {portrait && (
              <div className="relative mx-auto w-full max-w-[440px] lg:mr-0">
                <div className="rotate-[2.5deg] rounded-2xl border-[6px] border-paper shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
                  <ArtImage image={portrait} locale={locale} sizes="(min-width: 1024px) 440px, 90vw" priority className="rounded-[10px]" />
                </div>
                <p className="tag-hand absolute -bottom-6 -left-3 -rotate-6 text-[30px] text-sun">{s.handle}</p>
              </div>
            )}
          </div>

          <Reveal as="dl" className="mt-20 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-paper/25 pt-10 md:grid-cols-4">
            {s.facts.map((f, i) => (
              <div key={i} className="fade-rise" style={{ transitionDelay: `${i * 70}ms` }}>
                <dt className="sr-only">{t(f.label, locale)}</dt>
                <dd className="display text-[clamp(48px,6vw,88px)] text-sun">{f.value}</dd>
                <dd className="mt-2 max-w-[20ch] text-[16px] leading-snug text-paper/85">{t(f.label, locale)}</dd>
              </div>
            ))}
          </Reveal>
        </section>

        {/* ── Q&A: the artist's own words ── */}
        <section className="px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="qna-title">
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className="meta text-ink-3">{d["about.qnaEyebrow"]}</p>
              <h2 id="qna-title" className="display mt-3 text-[clamp(40px,6vw,88px)]">
                {s.artistName}
              </h2>
              <p className="mt-4 text-[17px] text-ink-2">{t(s.location, locale)}</p>
            </div>
            <dl className="divide-y divide-soot/10 border-y border-soot/10">
              {s.qna.map((item, i) => (
                <Reveal key={i} className="grid gap-3 py-8 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-8">
                  <dt className="fade-rise text-[22px] font-medium leading-tight">{t(item.q, locale)}</dt>
                  <dd className="fade-rise max-w-[62ch] text-[18px] leading-relaxed text-ink-2">{t(item.a, locale)}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* ── quote ── */}
        <section className="bg-sun px-4 py-20 text-soot sm:px-6 sm:py-28">
          <Reveal as="figure" className="mx-auto max-w-[1100px]">
            <p className="meta fade-rise">{d["about.quoteLabel"]}</p>
            <blockquote className="display fade-rise mt-6 text-[clamp(34px,5.4vw,84px)] normal-case leading-[0.95]">
              “{t(s.quote.text, locale)}”
            </blockquote>
            <figcaption className="tag-hand fade-rise mt-8 text-[32px]">— {t(s.quote.source, locale)}</figcaption>
          </Reveal>
        </section>

        {/* ── the cherry ── */}
        <section className="bg-soot px-4 py-20 text-paper sm:px-6 sm:py-28" aria-labelledby="cherry-title">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <p className="meta fade-rise text-fog">{d["about.cherryEyebrow"]}</p>
              <h2 id="cherry-title" className="display mt-3 text-[clamp(44px,7vw,112px)]">
                <span className="reveal-line">
                  <span>{t(s.cherry.title, locale)}</span>
                </span>
              </h2>
              <p className="fade-rise mt-6 max-w-[40ch] text-[20px] leading-snug text-paper/85">{t(s.cherry.text, locale)}</p>
              <span
                aria-hidden
                className="mt-10 block h-24 w-28 bg-spray"
                style={{ mask: "url(/brand/cherry-mark.svg) center / contain no-repeat", WebkitMask: "url(/brand/cherry-mark.svg) center / contain no-repeat" }}
              />
            </Reveal>
            {cherryPoster && (
              <div className="overflow-hidden rounded-2xl bg-soot-2" style={{ aspectRatio: "832 / 576" }}>
                <LoopVideo
                  className="h-full w-full object-cover"
                  poster="/art/killa-rary-piece-poster.jpg"
                  label={t(s.cherry.title, locale)}
                  sources={[
                    { src: "/video/killa-rary-piece.webm", type: "video/webm" },
                    { src: "/video/killa-rary-piece.mp4", type: "video/mp4" },
                  ]}
                />
              </div>
            )}
          </div>
        </section>

        {/* ── surfaces ── */}
        <section className="px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="surfaces-title">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="meta text-ink-3">{d["about.surfaces"]}</p>
              <h2 id="surfaces-title" className="display mt-3 max-w-[16ch] text-[clamp(36px,5vw,72px)]">
                {t(s.surfacesLine, locale)}
              </h2>
            </div>
            <Link href={href(locale, "gallery")} className="text-[17px] underline underline-offset-4">
              {d["about.toGallery"]} →
            </Link>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-3">
            {surfaces.map(({ c, art }) => (
              <li key={c.slug}>
                <Link
                  href={`${href(locale, "gallery")}?${locale === "lv" ? "virsma" : "surface"}=${c.slug}`}
                  className="group block overflow-hidden rounded-2xl"
                >
                  <span className="block overflow-hidden rounded-2xl">
                    <ArtImage
                      image={art!.images[0]}
                      locale={locale}
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="aspect-[4/5] transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]"
                      fill
                    />
                  </span>
                  <span className="display mt-4 flex items-center justify-between text-[32px]">
                    {t(c.name, locale)}
                    <span aria-hidden className="text-[24px] transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── services ── */}
        <section className="px-4 pb-20 sm:px-6 sm:pb-28" aria-labelledby="services-title">
          <h2 id="services-title" className="meta mb-6 text-ink-3">
            {d["about.servicesTitle"]}
          </h2>
          <ServiceList services={services} locale={locale} />
        </section>

        {/* ── process ── */}
        <section className="bg-paper-2 px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="process-title">
          <p className="meta text-ink-3">{d["about.processEyebrow"]}</p>
          <h2 id="process-title" className="display mt-3 text-[clamp(40px,6vw,96px)]">
            {d["about.processTitle"]}
          </h2>
          <Reveal as="ol" className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {s.process.map((p, i) => (
              <li key={i} className="fade-rise border-t-2 border-soot pt-5" style={{ transitionDelay: `${i * 80}ms` }}>
                <span className="display block text-[56px] text-spray-ink">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-[22px] font-medium">{t(p.title, locale)}</h3>
                <p className="mt-2 text-[17px] leading-snug text-ink-2">{t(p.text, locale)}</p>
              </li>
            ))}
          </Reveal>
          <p className="tag-hand mt-14 text-[clamp(30px,3.4vw,44px)]">{t(s.processTag, locale)}</p>
        </section>

        {/* ── car session + masterclass ── */}
        <section className="grid gap-4 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
          <article className="flex flex-col rounded-3xl bg-soot p-6 text-paper sm:p-10" aria-labelledby="car-title">
            <p className="meta text-fog">{d["about.carEyebrow"]}</p>
            <h2 id="car-title" className="display mt-3 text-[clamp(32px,4vw,56px)]">
              {t(s.carSession.title, locale)}
            </h2>
            <p className="mt-5 text-[18px] leading-snug text-paper/85">{t(s.carSession.text, locale)}</p>
            <ol className="mt-8 space-y-4">
              {s.carSession.steps.map((step, i) => (
                <li key={i} className="grid grid-cols-[2.5ch_1fr] gap-3 text-[17px] leading-snug">
                  <span className="meta pt-1 tabular-nums text-sun">{i + 1}</span>
                  {t(step, locale)}
                </li>
              ))}
            </ol>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-10">
              <p>
                <span className="display block text-[72px] text-sun">{s.carSession.price}</span>
                <span className="meta text-fog">{t(s.carSession.priceSub, locale)}</span>
              </p>
              <a
                href={s.dmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center rounded-full bg-sun px-6 text-[16px] font-medium text-soot transition-transform duration-[var(--duration-tap)] active:scale-[0.97]"
              >
                {d["about.dmCta"]}
              </a>
            </div>
            <p className="mt-6 text-[14px] text-fog">{t(s.carSession.note, locale)}</p>
          </article>

          <article className="flex flex-col rounded-3xl bg-teal p-6 text-soot sm:p-10" aria-labelledby="mc-title">
            <p className="meta">{d["about.mcEyebrow"]}</p>
            <h2 id="mc-title" className="display mt-3 text-[clamp(32px,4vw,56px)]">
              {t(s.masterclass.title, locale)}
            </h2>
            <p className="mt-5 text-[19px] font-medium leading-snug">{t(s.masterclass.sub, locale)}</p>
            <p className="mt-3 text-[17px] leading-snug">{t(s.masterclass.text, locale)}</p>
            <ol className="mt-8 space-y-4">
              {s.masterclass.steps.map((step, i) => (
                <li key={i} className="grid grid-cols-[2.5ch_1fr] gap-3 text-[17px] leading-snug">
                  <span className="meta pt-1 tabular-nums">{i + 1}</span>
                  {t(step, locale)}
                </li>
              ))}
            </ol>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-6 pt-10">
              <p className="max-w-[30ch] text-[15px]">{t(s.masterclass.note, locale)}</p>
              <a
                href="#commission"
                data-project-type="masterclass"
                className="inline-flex h-12 items-center rounded-full bg-soot px-6 text-[16px] font-medium text-paper transition-transform duration-[var(--duration-tap)] active:scale-[0.97]"
              >
                {d["about.mcTitle"]}
              </a>
            </div>
          </article>
        </section>

        {/* ── commission ── */}
        <section id="commission" className="scroll-mt-20 bg-spray px-4 py-20 text-soot sm:px-6 sm:py-28" aria-labelledby="commission-title">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 id="commission-title" className="display text-[clamp(48px,7vw,112px)] max-sm:text-[clamp(34px,11vw,48px)]">
                {d["about.contactTitle"]}
              </h2>
              <p className="mt-6 max-w-[36ch] text-[19px] leading-snug">{d["about.contactSub"]}</p>
              <p className="mt-8 text-[17px]">
                <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  {d["about.instagram"]} · @{s.handle}
                </a>
              </p>
              <p className="meta mt-3">{t(s.shipping, locale)}</p>
            </div>
            <CommissionForm locale={locale} dict={formDict} artworks={artworkTitles} dmUrl={s.dmUrl} />
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
