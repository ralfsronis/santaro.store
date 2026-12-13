import "server-only";
import manifest from "@/content/image-manifest.json";
import type { Localized } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";

type Entry = { src: string; width: number; height: number; color: string; blur: string; widths: number[] };

/** A bundled image from public/art (built by scripts/build-images.ts) as a MediaImage. */
export function staticImage(key: string, alt: Localized): MediaImage | null {
  const m = (manifest as Record<string, Entry>)[key];
  if (!m) return null;
  return { id: key, bucket: "static", path: `/art/${key}`, width: m.width, height: m.height, color: m.color, blur: m.blur, widths: m.widths, alt };
}
