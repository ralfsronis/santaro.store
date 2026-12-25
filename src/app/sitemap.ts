export const dynamic = "force-static";
import type { MetadataRoute } from "next";
import { getArtworks, getPosts } from "@/lib/data/public";
import { env } from "@/lib/env";
import { href, type RouteKey } from "@/lib/i18n/config";

/** Every public URL in both languages, with hreflang alternates. Admin is never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [artworks, posts] = await Promise.all([getArtworks(), getPosts()]);
  const entry = (route: RouteKey, slug?: string, lastModified?: string, priority = 0.6): MetadataRoute.Sitemap[number] => ({
    url: `${env.siteUrl}${href("lv", route, slug)}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: {
      languages: {
        lv: `${env.siteUrl}${href("lv", route, slug)}`,
        en: `${env.siteUrl}${href("en", route, slug)}`,
      },
    },
  });
  const withEn = (e: MetadataRoute.Sitemap[number]) => [e, { ...e, url: e.alternates!.languages!.en as string }];

  return [
    ...withEn(entry("home", undefined, undefined, 1)),
    ...withEn(entry("gallery", undefined, undefined, 0.9)),
    ...withEn(entry("about", undefined, undefined, 0.8)),
    ...(posts.length ? withEn(entry("journal", undefined, posts[0]?.publishedAt, 0.6)) : []),
    ...artworks.flatMap((a) => withEn(entry("gallery", a.slug, a.updatedAt, 0.7))),
    ...posts.flatMap((p) => withEn(entry("journal", p.slug, p.publishedAt, 0.5))),
  ];
}
