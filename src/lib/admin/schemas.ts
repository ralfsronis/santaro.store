import { z } from "zod";

const clean = (v: { lv?: string; en?: string }) => Object.fromEntries(Object.entries(v).map(([k, s]) => [k, (s ?? "").trim()]).filter(([, s]) => s));
export const localized = (max = 5000) =>
  z.object({ lv: z.string().max(max).optional(), en: z.string().max(max).optional() }).default({}).transform(clean);
export const requiredLocalized = (max = 200) =>
  localized(max).refine((v) => Boolean(v.lv || v.en), { message: "Fill in at least one language." });

export const slug = z
  .string()
  .trim()
  .min(1, "Slug is required.")
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens.");

export const artworkSchema = z.object({
  slug,
  title: requiredLocalized(200),
  caption: localized(300),
  description: localized(),
  story: localized(),
  process: localized(),
  location: localized(200),
  medium: localized(200),
  year: z.number().int().min(1990).max(2100).nullable(),
  dimensions: z.string().trim().max(120).nullable(),
  availability: z.enum(["available", "sold", "commission"]).nullable(),
  priceCents: z.number().int().min(0).max(100_000_000).nullable(),
  priceNote: localized(200),
  featured: z.boolean(),
  status: z.enum(["draft", "published"]),
  seoTitle: localized(70),
  seoDescription: localized(170),
  categoryId: z.uuid().nullable(),
  collectionIds: z.array(z.uuid()).max(50),
  images: z.array(z.object({ mediaId: z.uuid() })).max(40),
});
export type ArtworkInput = z.input<typeof artworkSchema>;

export const postSchema = z
  .object({
    slug,
    title: requiredLocalized(200),
    excerpt: localized(400),
    content: z.object({ lv: z.unknown().optional(), en: z.unknown().optional() }),
    contentHtml: z.object({ lv: z.string().max(400_000).optional(), en: z.string().max(400_000).optional() }),
    coverId: z.uuid().nullable(),
    status: z.enum(["draft", "scheduled", "published"]),
    publishedAt: z.iso.datetime({ offset: true }).nullable(),
    seoTitle: localized(70),
    seoDescription: localized(170),
    artworkIds: z.array(z.uuid()).max(40),
  })
  .refine((p) => p.status === "draft" || p.publishedAt, { message: "Pick a publish date.", path: ["publishedAt"] });
export type PostInput = z.input<typeof postSchema>;

export function firstIssue(e: z.ZodError) {
  const i = e.issues[0];
  return i ? `${i.path.join(".") || "form"}: ${i.message}` : "Invalid input";
}
