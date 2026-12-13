/**
 * Public, cached read model. Every function here is safe for `use cache`:
 * it uses the cookie-less anon client, so RLS guarantees only published content is returned.
 * Admin mutations call revalidateTag()/updateTag() with the tags below.
 */
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "@/lib/supabase/public";
import type { Localized } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";
import * as seed from "@/content/seed-content";
import manifest from "@/content/image-manifest.json";

export const TAGS = {
  artworks: "artworks",
  posts: "posts",
  settings: "settings",
  taxonomy: "taxonomy",
  translations: "translations",
} as const;

export type Category = { id: string; slug: string; name: Localized };
export type Collection = { id: string; slug: string; name: Localized; description: Localized };

export type Artwork = {
  id: string;
  slug: string;
  title: Localized;
  caption: Localized;
  description: Localized;
  story: Localized;
  process: Localized;
  location: Localized;
  medium: Localized;
  year: number | null;
  dimensions: string | null;
  availability: "available" | "sold" | "commission" | null;
  priceCents: number | null;
  currency: string;
  priceNote: Localized;
  featured: boolean;
  category: Category | null;
  collections: string[];
  images: MediaImage[];
  seoTitle: Localized;
  seoDescription: Localized;
  updatedAt: string;
};

export type PostSummary = {
  id: string;
  slug: string;
  title: Localized;
  excerpt: Localized;
  cover: MediaImage | null;
  publishedAt: string;
  category: Category | null;
  tags: { slug: string; name: Localized }[];
};
export type Post = PostSummary & {
  contentHtml: Localized;
  seoTitle: Localized;
  seoDescription: Localized;
  artworkSlugs: string[];
  updatedAt: string;
};

export type Service = { slug: string; title: Localized; detail: Localized };
export type SiteSettings = Omit<seed.SiteSettings, "services">;

// ───────────────────────── row mapping ─────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapMedia(m: any): MediaImage {
  return {
    id: m.id,
    bucket: m.bucket,
    path: m.path,
    width: m.width,
    height: m.height,
    color: m.color,
    blur: m.blur,
    widths: m.widths ?? [],
    alt: m.alt ?? {},
  };
}

const ARTWORK_SELECT = `
  id, slug, title, caption, description, story, process, location, medium, year, dimensions,
  availability, price_cents, currency, price_note, featured, seo_title, seo_description, updated_at,
  category:categories(id, slug, name),
  images:artwork_images(sort_order, media:media_assets(*)),
  collections:artwork_collections(collection:collections(slug))
`;

function mapArtwork(r: any): Artwork {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    caption: r.caption,
    description: r.description,
    story: r.story,
    process: r.process,
    location: r.location,
    medium: r.medium,
    year: r.year,
    dimensions: r.dimensions,
    availability: r.availability,
    priceCents: r.price_cents,
    currency: r.currency,
    priceNote: r.price_note,
    featured: r.featured,
    category: r.category ?? null,
    collections: (r.collections ?? []).map((c: any) => c.collection?.slug).filter(Boolean),
    images: (r.images ?? [])
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((i: any) => mapMedia(i.media)),
    seoTitle: r.seo_title ?? {},
    seoDescription: r.seo_description ?? {},
    updatedAt: r.updated_at,
  };
}

const POST_SUMMARY_SELECT = `
  id, slug, title, excerpt, published_at,
  cover:media_assets(*),
  category:categories(id, slug, name),
  tags:post_tags(tag:tags(slug, name))
`;

function mapPostSummary(r: any): PostSummary {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    cover: r.cover ? mapMedia(r.cover) : null,
    publishedAt: r.published_at,
    category: r.category ?? null,
    tags: (r.tags ?? []).map((t: any) => t.tag).filter(Boolean),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ───────────────────────── seed fallback (no Supabase configured) ─────────────────────────

const seedCategories: Category[] = seed.categories.map((c) => ({ id: c.slug, slug: c.slug, name: c.name }));

function seedArtworks(): Artwork[] {
  const m = manifest as Record<string, { src: string; width: number; height: number; color: string; blur: string; widths: number[] }>;
  return seed.artworks.map((a) => {
    const img = m[a.image];
    return {
      id: a.slug,
      slug: a.slug,
      title: a.title,
      caption: a.caption ?? {},
      description: a.description ?? {},
      story: a.story ?? {},
      process: a.process ?? {},
      location: a.location ?? {},
      medium: a.medium ?? {},
      year: a.year ?? null,
      dimensions: a.dimensions ?? null,
      availability: a.availability ?? null,
      priceCents: null,
      currency: "EUR",
      priceNote: a.priceNote ?? {},
      featured: Boolean(a.featured),
      category: seedCategories.find((c) => c.slug === a.category) ?? null,
      collections: a.collections ?? [],
      images: [
        {
          id: a.image,
          bucket: "static",
          path: img.src,
          width: img.width,
          height: img.height,
          color: img.color,
          blur: img.blur,
          widths: img.widths,
          alt: a.alt,
        },
      ],
      seoTitle: {},
      seoDescription: {},
      updatedAt: "2026-12-13T00:00:00.000Z",
    };
  });
}

// ───────────────────────── queries ─────────────────────────

export async function getArtworks(): Promise<Artwork[]> {
  "use cache";
  cacheTag(TAGS.artworks);
  cacheLife("days");
  const db = publicClient();
  if (!db) return seedArtworks();
  const { data, error } = await db
    .from("artworks")
    .select(ARTWORK_SELECT)
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getArtworks: ${error.message}`);
  return (data ?? []).map(mapArtwork);
}

export async function getArtwork(slug: string): Promise<Artwork | null> {
  const all = await getArtworks();
  return all.find((a) => a.slug === slug) ?? null;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(TAGS.taxonomy);
  cacheLife("days");
  const db = publicClient();
  if (!db) return seedCategories;
  const { data, error } = await db.from("categories").select("id, slug, name").order("sort_order");
  if (error) throw new Error(`getCategories: ${error.message}`);
  return data ?? [];
}

export async function getCollections(): Promise<Collection[]> {
  "use cache";
  cacheTag(TAGS.taxonomy);
  cacheLife("days");
  const db = publicClient();
  if (!db) return seed.collections.map((c) => ({ id: c.slug, slug: c.slug, name: c.name, description: c.description }));
  const { data, error } = await db
    .from("collections")
    .select("id, slug, name, description")
    .eq("status", "published")
    .order("sort_order");
  if (error) throw new Error(`getCollections: ${error.message}`);
  return data ?? [];
}

export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("days");
  const db = publicClient();
  if (!db) return seed.siteSettings.services;
  const { data, error } = await db.from("services").select("slug, title, detail").eq("status", "published").order("sort_order");
  if (error) throw new Error(`getServices: ${error.message}`);
  return data ?? [];
}

const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("days");
  const { services: _s, ...defaults } = seed.siteSettings;
  void _s;
  const db = publicClient();
  if (!db) return defaults;
  const { data, error } = await db.from("site_settings").select("key, value");
  if (error) throw new Error(`getSettings: ${error.message}`);
  const merged: Record<string, unknown> = { ...defaults };
  for (const row of data ?? []) merged[camel(row.key)] = row.value;
  return merged as SiteSettings;
}

/** UI string overrides managed in /admin/translations. */
export async function getTranslationOverrides(): Promise<Record<string, Localized>> {
  "use cache";
  cacheTag(TAGS.translations);
  cacheLife("days");
  const db = publicClient();
  if (!db) return {};
  const { data, error } = await db.from("translations").select("key, locale, value");
  if (error) throw new Error(`getTranslationOverrides: ${error.message}`);
  const out: Record<string, Localized> = {};
  for (const r of data ?? []) (out[r.key] ??= {})[r.locale as "lv" | "en"] = r.value;
  return out;
}

/**
 * Posts. Scheduled posts become visible through RLS as soon as their time passes,
 * so this cache is short-lived ("minutes") to pick them up without a cron job.
 */
export async function getPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheTag(TAGS.posts);
  cacheLife("minutes");
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("blog_posts")
    .select(POST_SUMMARY_SELECT)
    .in("status", ["published", "scheduled"]) // RLS hides future-dated posts
    .order("published_at", { ascending: false });
  if (error) throw new Error(`getPosts: ${error.message}`);
  return (data ?? []).map(mapPostSummary);
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(TAGS.posts, `post:${slug}`);
  cacheLife("minutes");
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db
    .from("blog_posts")
    .select(`${POST_SUMMARY_SELECT}, content_html, seo_title, seo_description, updated_at, artworks:blog_post_artworks(artwork:artworks(slug))`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`getPost: ${error.message}`);
  if (!data) return null;
  return {
    ...mapPostSummary(data),
    contentHtml: data.content_html ?? {},
    seoTitle: data.seo_title ?? {},
    seoDescription: data.seo_description ?? {},
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    artworkSlugs: (data.artworks ?? []).map((a: any) => a.artwork?.slug).filter(Boolean),
    updatedAt: data.updated_at,
  };
}

export async function getPostsForArtwork(artworkId: string): Promise<PostSummary[]> {
  "use cache";
  cacheTag(TAGS.posts);
  cacheLife("minutes");
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("blog_post_artworks")
    .select(`post:blog_posts(${POST_SUMMARY_SELECT})`)
    .eq("artwork_id", artworkId);
  if (error) throw new Error(`getPostsForArtwork: ${error.message}`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => r.post).filter(Boolean).map(mapPostSummary);
}

export async function getYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
