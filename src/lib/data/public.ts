/**
 * Read model for the static build. All content lives in the repository:
 *   src/content/seed-content.ts   artworks, categories, collections, texts, services
 *   src/content/image-manifest.json  image sizes (rebuilt by `npm run images`)
 *   content/journal/*.md          journal posts (see content/journal/README.md)
 * Editing any of these and pushing to GitHub rebuilds the site; there is no database.
 */
import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Localized } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";
import * as seed from "@/content/seed-content";
import manifest from "@/content/image-manifest.json";
import { markdownToHtml } from "@/lib/markdown";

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

// ───────────────────────── artworks ─────────────────────────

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

const ARTWORKS = seedArtworks();

export async function getArtworks(): Promise<Artwork[]> {
  return ARTWORKS;
}

export async function getArtwork(slug: string): Promise<Artwork | null> {
  return ARTWORKS.find((a) => a.slug === slug) ?? null;
}

export async function getCategories(): Promise<Category[]> {
  return seedCategories;
}

export async function getCollections(): Promise<Collection[]> {
  return seed.collections.map((c) => ({ id: c.slug, slug: c.slug, name: c.name, description: c.description }));
}

export async function getServices(): Promise<Service[]> {
  return seed.siteSettings.services;
}

export async function getSettings(): Promise<SiteSettings> {
  const { services: _s, ...settings } = seed.siteSettings;
  void _s;
  return settings;
}

/** UI string overrides: none in the static build (edit src/lib/i18n/dictionary.ts instead). */
export async function getTranslationOverrides(): Promise<Record<string, Localized>> {
  return {};
}

// ───────────────────────── journal (Markdown files) ─────────────────────────

const JOURNAL_DIR = path.join(process.cwd(), "content", "journal");
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type Front = Record<string, string>;

function parseFront(raw: string): { front: Front; body: string } {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { front: {}, body: raw };
  const front: Front = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z_]+):\s*(.*?)\s*(?:#.*)?$/);
    if (kv) front[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { front, body: m[2] };
}

let postsPromise: Promise<Post[]> | null = null;

async function loadPosts(): Promise<Post[]> {
  let files: string[] = [];
  try {
    files = await readdir(JOURNAL_DIR);
  } catch {
    return [];
  }
  const bySlug = new Map<string, Partial<Record<"lv" | "en", { front: Front; body: string }>>>();
  for (const file of files) {
    const m = file.match(/^(.+)\.(lv|en)\.md$/);
    if (!m || !SLUG.test(m[1])) continue;
    const entry = bySlug.get(m[1]) ?? {};
    entry[m[2] as "lv" | "en"] = parseFront(await readFile(path.join(JOURNAL_DIR, file), "utf8"));
    bySlug.set(m[1], entry);
  }
  const today = new Date().toISOString().slice(0, 10);
  const posts: Post[] = [];
  for (const [slug, langs] of bySlug) {
    const any = (langs.lv ?? langs.en)!;
    const date = (langs.lv?.front.date || langs.en?.front.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) continue; // undated or scheduled
    const field = (k: string): Localized => ({ lv: langs.lv?.front[k] || undefined, en: langs.en?.front[k] || undefined });
    const cover = any.front.cover ? (ARTWORKS.find((a) => a.slug === any.front.cover)?.images[0] ?? null) : null;
    posts.push({
      id: slug,
      slug,
      title: field("title"),
      excerpt: field("excerpt"),
      cover,
      publishedAt: `${date}T09:00:00.000Z`,
      category: null,
      tags: [],
      contentHtml: { lv: langs.lv ? markdownToHtml(langs.lv.body) : undefined, en: langs.en ? markdownToHtml(langs.en.body) : undefined },
      seoTitle: {},
      seoDescription: {},
      artworkSlugs: (any.front.artworks ?? "").split(",").map((x) => x.trim()).filter(Boolean),
      updatedAt: `${date}T09:00:00.000Z`,
    });
  }
  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

function allPosts() {
  return (postsPromise ??= loadPosts());
}

export async function getPosts(): Promise<PostSummary[]> {
  return allPosts();
}

export async function getPost(slug: string): Promise<Post | null> {
  return (await allPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getPostsForArtwork(artworkId: string): Promise<PostSummary[]> {
  return (await allPosts()).filter((p) => p.artworkSlugs.includes(artworkId));
}

export async function getYear(): Promise<number> {
  return new Date().getFullYear();
}
