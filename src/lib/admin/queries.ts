import "server-only";
import type { MediaImage } from "@/lib/media";
import type { AdminContext } from "./auth";

export const MEDIA_COLS = "id, bucket, path, width, height, color, blur, widths, alt";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toImage(m: any): MediaImage {
  return { id: m.id, bucket: m.bucket, path: m.path, width: m.width, height: m.height, color: m.color, blur: m.blur, widths: m.widths ?? [], alt: m.alt ?? {} };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function listMedia(ctx: AdminContext, limit = 400): Promise<(MediaImage & { createdAt: string })[]> {
  const { data } = await ctx.db.from("media_assets").select(`${MEDIA_COLS}, created_at`).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map((m) => ({ ...toImage(m), createdAt: m.created_at }));
}
