import { env } from "@/lib/env";
import type { Localized } from "@/lib/i18n/config";

export type MediaImage = {
  id: string;
  bucket: "static" | "media";
  path: string;
  width: number;
  height: number;
  color: string | null;
  blur: string | null;
  widths: number[];
  alt: Localized;
};

function base(img: Pick<MediaImage, "bucket" | "path">) {
  if (img.bucket === "static") return img.path;
  return `${env.supabaseUrl}/storage/v1/object/public/media/${img.path}`;
}

export function srcSet(img: MediaImage, format: "avif" | "webp") {
  return img.widths.map((w) => `${base(img)}-${w}.${format} ${w}w`).join(", ");
}

/** Largest web derivative (or the shipped original for imported images). */
export function largestUrl(img: MediaImage, format: "webp" | "avif" = "webp") {
  const w = Math.max(...img.widths);
  return `${base(img)}-${w}.${format}`;
}

export function fallbackUrl(img: MediaImage) {
  if (img.bucket === "static") return `${img.path}.jpg`;
  return largestUrl(img, "webp");
}

export function absoluteUrl(path: string) {
  return path.startsWith("http") ? path : `${env.siteUrl}${path}`;
}
