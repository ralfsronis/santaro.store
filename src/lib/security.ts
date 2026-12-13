import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** Salted hash of the caller's IP. The raw IP is never stored. */
export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt && process.env.NODE_ENV === "production") throw new Error("RATE_LIMIT_SALT is not configured");
  return createHash("sha256").update(`${salt ?? "dev"}:${ip}`).digest("hex").slice(0, 32);
}

const SIGNATURES: { type: string; test: (b: Uint8Array) => boolean }[] = [
  { type: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    type: "image/webp",
    test: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
  { type: "application/pdf", test: (b) => String.fromCharCode(...b.slice(0, 5)) === "%PDF-" },
  { type: "image/avif", test: (b) => String.fromCharCode(...b.slice(4, 12)) === "ftypavif" },
];

/** Detects the real type from magic bytes; the browser-supplied MIME type is not trusted. */
export function sniffType(bytes: Uint8Array, allowed: string[]): string | null {
  for (const s of SIGNATURES) if (allowed.includes(s.type) && s.test(bytes)) return s.type;
  return null;
}

export const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "application/pdf": "pdf",
};
