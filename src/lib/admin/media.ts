import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { Localized } from "@/lib/i18n/config";
import { EXT, sniffType } from "@/lib/security";
import type { AdminContext } from "./auth";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const IMAGE_MAX = 25 * 1024 * 1024;
const WIDTHS = [480, 960, 1600];

type Derived = { widths: number[]; width: number; height: number; color: string; blur: string };

/**
 * Original → private `originals` bucket (untouched). Web copies → public `media` bucket as
 * `<path>-<w>.avif|webp` at 480/960/1600 (never upscaled), EXIF stripped (no GPS leaks),
 * orientation applied. Also a dominant colour and a 16px blur preview for instant placeholders.
 */
async function derive(ctx: AdminContext, bytes: Uint8Array, path: string): Promise<Derived> {
  const base = sharp(bytes, { failOn: "error" }).rotate();
  const meta = await base.metadata();
  const width = meta.autoOrient?.width ?? meta.width ?? 0;
  const height = meta.autoOrient?.height ?? meta.height ?? 0;
  if (!width || !height) throw new Error("Unreadable image");
  const widths = WIDTHS.filter((w) => w <= width);
  if (widths.length === 0 || (width > widths[widths.length - 1] && width < 1600)) widths.push(width);
  const uniq = [...new Set(widths)].sort((a, b) => a - b);

  for (const w of uniq) {
    const resized = base.clone().resize({ width: w, withoutEnlargement: true });
    const [avif, webp] = await Promise.all([resized.clone().avif({ quality: 55, effort: 4 }).toBuffer(), resized.clone().webp({ quality: 80 }).toBuffer()]);
    for (const [buf, fmt] of [[avif, "avif"], [webp, "webp"]] as const) {
      const { error } = await ctx.db.storage.from("media").upload(`${path}-${w}.${fmt}`, buf, {
        contentType: `image/${fmt}`,
        cacheControl: "31536000",
        upsert: true,
      });
      if (error) throw new Error(`Upload failed: ${error.message}`);
    }
  }
  const { dominant } = await base.clone().stats();
  const color = `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const tiny = await base.clone().resize(16).webp({ quality: 40 }).toBuffer();
  return { widths: uniq, width, height, color, blur: `data:image/webp;base64,${tiny.toString("base64")}` };
}

async function readImage(file: File) {
  if (file.size > IMAGE_MAX) throw new Error(`${file.name}: larger than 25 MB`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(bytes, IMAGE_TYPES);
  if (!type) throw new Error(`${file.name}: not a JPEG, PNG, WebP or AVIF image`);
  return { bytes, type };
}

export async function createMedia(ctx: AdminContext, file: File, alt: Localized = {}) {
  const { bytes, type } = await readImage(file);
  const id = randomUUID();
  const path = `${new Date().toISOString().slice(0, 7)}/${id}`;
  const originalPath = `${path}.${EXT[type]}`;
  const { error: oErr } = await ctx.db.storage.from("originals").upload(originalPath, bytes, { contentType: type });
  if (oErr) throw new Error(`Upload failed: ${oErr.message}`);
  const d = await derive(ctx, bytes, path);
  const { data, error } = await ctx.db
    .from("media_assets")
    .insert({ id, bucket: "media", path, original_path: originalPath, mime: type, width: d.width, height: d.height, bytes: file.size, color: d.color, blur: d.blur, widths: d.widths, alt, created_by: ctx.userId })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

/** Swap the file behind an asset (keeps its id, so every artwork/post using it updates). */
export async function replaceMedia(ctx: AdminContext, id: string, file: File) {
  const { data: row, error } = await ctx.db.from("media_assets").select("bucket, path, widths, original_path").eq("id", id).single();
  if (error || !row) throw new Error("Not found");
  const { bytes, type } = await readImage(file);
  const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}`;
  const originalPath = `${path}.${EXT[type]}`;
  const { error: oErr } = await ctx.db.storage.from("originals").upload(originalPath, bytes, { contentType: type });
  if (oErr) throw new Error(oErr.message);
  const d = await derive(ctx, bytes, path);
  const { error: uErr } = await ctx.db
    .from("media_assets")
    .update({ bucket: "media", path, original_path: originalPath, mime: type, width: d.width, height: d.height, bytes: file.size, color: d.color, blur: d.blur, widths: d.widths })
    .eq("id", id);
  if (uErr) throw new Error(uErr.message);
  await removeFiles(ctx, row);
}

export async function removeFiles(ctx: AdminContext, row: { bucket: string; path: string; widths: number[]; original_path: string | null }) {
  if (row.bucket === "media") {
    await ctx.db.storage.from("media").remove(row.widths.flatMap((w) => [`${row.path}-${w}.avif`, `${row.path}-${w}.webp`]));
  }
  if (row.original_path) await ctx.db.storage.from("originals").remove([row.original_path]);
}
