import type { Localized } from "@/lib/i18n/config";

/** Reads `${name}.lv` / `${name}.en` from a form into a localized value without empty strings. */
export function readLocalized(form: FormData, name: string): Localized {
  const out: Localized = {};
  for (const l of ["lv", "en"] as const) {
    const v = String(form.get(`${name}.${l}`) ?? "").trim();
    if (v) out[l] = v;
  }
  return out;
}

const LV_MAP: Record<string, string> = { ā: "a", č: "c", ē: "e", ģ: "g", ī: "i", ķ: "k", ļ: "l", ņ: "n", š: "s", ū: "u", ž: "z", ō: "o", ŗ: "r" };

/** "Zilais bullis" → "zilais-bullis" (Latvian letters transliterated). */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[āčēģīķļņšūžōŗ]/g, (c) => LV_MAP[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
