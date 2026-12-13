import "../globals.css";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteChrome } from "@/components/chrome/SiteChrome";
import { StageHost } from "@/components/stage/StageHost";
import { getPosts, getSettings, getTranslationOverrides, getYear } from "@/lib/data/public";
import { buildDict, pick } from "@/lib/i18n/dictionary";
import { href, isLocale, locales, t, type Locale } from "@/lib/i18n/config";
import { env } from "@/lib/env";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#faf9f6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "lv";
  const s = await getSettings();
  const title = t(s.seo.title, locale);
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s — ${s.artistName}` },
    description: t(s.seo.description, locale),
    applicationName: s.artistName,
    authors: [{ name: s.artistName, url: s.instagramUrl }],
    openGraph: {
      type: "website",
      siteName: s.artistName,
      locale: locale === "lv" ? "lv_LV" : "en_US",
      alternateLocale: locale === "lv" ? ["en_US"] : ["lv_LV"],
      images: [{ url: "/stage/og.jpg", width: 1200, height: 630, alt: s.artistName }],
    },
    twitter: { card: "summary_large_image" },
    alternates: {
      canonical: href(locale, "home"),
      languages: { lv: href("lv", "home"), en: href("en", "home"), "x-default": href("lv", "home") },
    },
    manifest: "/manifest.webmanifest",
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [settings, overrides, posts, year] = await Promise.all([getSettings(), getTranslationOverrides(), getPosts(), getYear()]);
  const dict = buildDict(locale, overrides);

  return (
    <html lang={locale} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="preload" href="/fonts/archivo-black-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/space-grotesk-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="grain bg-paper text-soot">
        <a href="#main" className="skip-link">
          {dict["nav.skip"]}
        </a>
        <SiteChrome
          locale={locale}
          dict={pick(dict, ["nav.home", "nav.about", "nav.gallery", "nav.journal", "nav.contact", "nav.menu", "nav.close", "nav.language", "sound.on", "sound.off"])}
          instagramUrl={settings.instagramUrl}
          handle={settings.handle}
          artistName={settings.artistName}
          showJournal={posts.length > 0}
          year={year}
        />
        {children}
        <Suspense fallback={null}>
          <StageHost
            locale={locale}
            dict={pick(dict, ["home.world", "home.worldSub", "home.character", "home.characterSub", "home.hint", "home.hintTouch", "home.altNav", "home.gyro"])}
          />
        </Suspense>
      </body>
    </html>
  );
}
