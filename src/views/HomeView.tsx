import type { Metadata } from "next";
import { LensHero, type World } from "@/components/home/LensHero";
import { getArtworks, getSettings, getTranslationOverrides } from "@/lib/data/public";
import { buildDict } from "@/lib/i18n/dictionary";
import { href, t, type Locale } from "@/lib/i18n/config";
import { largestUrl } from "@/lib/media";
import { JsonLd, personSchema } from "@/lib/seo";

export async function viewMetadata(locale: Locale): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { absolute: t(s.seo.title, locale) },
    alternates: { canonical: href(locale, "home"), languages: { lv: href("lv", "home"), en: href("en", "home"), "x-default": "/" } },
  };
}

/** The artist's own pieces seen through the lens, with the point each crop centres on. */
const WORLDS: { slug: string; focal: [number, number] }[] = [
  { slug: "signed-original", focal: [0.52, 0.5] }, // red devil on white brick
  { slug: "bmw-e30-cartoon-wrap", focal: [0.5, 0.55] },
  { slug: "underpass-rainbow-drip", focal: [0.5, 0.45] },
];

export default async function Home({ locale }: { locale: Locale }) {
  const [s, overrides, artworks] = await Promise.all([getSettings(), getTranslationOverrides(), getArtworks()]);
  const d = buildDict(locale, overrides);
  const worlds: World[] = WORLDS.flatMap(({ slug, focal }) => {
    const a = artworks.find((x) => x.slug === slug);
    const img = a?.images[0];
    if (!a || !img) return [];
    return [{ key: slug, label: t(a.title, locale), src: largestUrl(img, "webp"), thumb: `${img.path}-${Math.min(...img.widths)}.webp`, focal }];
  });

  return (
    <main id="main">
      <JsonLd data={personSchema(s, locale)} />
      <link rel="preload" as="image" href={worlds[0]?.src} fetchPriority="high" />
      <LensHero
        artistName={s.artistName}
        role={t(s.role, locale)}
        worlds={worlds}
        galleryHref={href(locale, "gallery")}
        aboutHref={href(locale, "about")}
        dict={{
          lensLine: d["home.lensLine"],
          insideLine: d["home.insideLine"],
          dive: d["home.dive"],
          back: d["home.back"],
          worlds: d["home.worlds"],
          gallery: d["home.gallery"],
          about: d["home.about"],
          dragHint: d["home.dragHint"],
          sceneLabel: d["home.sceneLabel"],
        }}
      />
    </main>
  );
}
