import type { Metadata } from "next";
import { HomePoster } from "@/components/stage/HomePoster";
import { getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, isLocale, t, type Locale } from "@/lib/i18n/config";
import { JsonLd, personSchema } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const s = await getSettings();
  return {
    title: { absolute: t(s.seo.title, locale) },
    alternates: { canonical: href(locale, "home"), languages: { lv: href("lv", "home"), en: href("en", "home"), "x-default": "/" } },
  };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const [s, overrides] = await Promise.all([getSettings(), getTranslationOverrides()]);
  const dict = buildDict(locale, overrides);

  return (
    <main id="main" className="relative h-[100svh] min-h-[560px] overflow-hidden" aria-describedby="scene-desc">
      <JsonLd data={personSchema(s, locale)} />
      <p id="scene-desc" className="sr-only">
        {dict["home.sceneLabel"]}
      </p>

      {/* back layer: the name sits behind the cherries */}
      <h1
        className="display pointer-events-none absolute inset-x-0 top-[13svh] z-0 select-none text-center text-[clamp(92px,23vw,420px)] leading-[0.8] text-soot portrait:top-[16svh] portrait:text-[clamp(84px,31vw,300px)]"
        aria-label={s.artistName}
      >
        <span className="block" aria-hidden>
          Killa
        </span>
        <span className="block" aria-hidden>
          Rary
        </span>
      </h1>

      <HomePoster />

      {/* front layer: outlined name over the scene — the cherries sit between the two layers */}
      <div
        aria-hidden
        className="display pointer-events-none absolute inset-x-0 top-[13svh] z-[15] select-none text-center text-[clamp(92px,23vw,420px)] leading-[0.8] text-transparent portrait:top-[16svh] portrait:text-[clamp(84px,31vw,300px)]"
        style={{ WebkitTextStroke: "1.5px rgba(23,21,18,0.55)", clipPath: "inset(52% 0 0 0)" }}
      >
        <span className="block">Killa</span>
        <span className="block">Rary</span>
      </div>

      <div className="pointer-events-none absolute bottom-20 left-4 z-20 hidden max-w-[260px] sm:left-6 lg:block xl:max-w-[300px]">
        <p className="meta text-ink-3">{t(s.role, locale)}</p>
        <p className="mt-2 text-[15px] leading-snug text-ink-2">{t(s.heroTag, locale)}</p>
      </div>
      <p className="meta pointer-events-none absolute left-4 top-[72px] z-20 text-ink-3 sm:left-6 lg:hidden">{t(s.role, locale)}</p>
    </main>
  );
}
