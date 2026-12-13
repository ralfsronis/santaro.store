export const locales = ["lv", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "lv";
export const LOCALE_COOKIE = "kr-locale";

export type Localized = Partial<Record<Locale, string>>;

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (locales as readonly string[]).includes(v);
}

/** Pick a localised string, falling back to the other locale. */
export function t(v: Localized | null | undefined, locale: Locale): string {
  if (!v) return "";
  return v[locale] || v[locale === "lv" ? "en" : "lv"] || "";
}

/**
 * Public URL structure.
 * LV (default) is unprefixed with Latvian segments; EN is prefixed with English segments.
 * Internally every route lives under app/[locale]/<internal segment>.
 */
export const routeSegments = {
  gallery: { lv: "galerija", en: "gallery" },
  about: { lv: "par-mani", en: "about" },
  journal: { lv: "zurnals", en: "journal" },
} as const;
export type RouteKey = "home" | keyof typeof routeSegments;

export function href(locale: Locale, route: RouteKey, slug?: string): string {
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  if (route === "home") return prefix || "/";
  const seg = routeSegments[route][locale];
  return `${prefix}/${seg}${slug ? `/${encodeURIComponent(slug)}` : ""}`;
}

/** Maps a public LV first segment to the internal segment, e.g. "galerija" → "gallery". */
export const lvSegmentToInternal: Record<string, string> = Object.fromEntries(
  Object.entries(routeSegments).map(([internal, s]) => [s.lv, internal]),
);
export const internalSegments = new Set(Object.keys(routeSegments));

/** Given an internal path ("/en/gallery/x" or "/lv/gallery/x") return the equivalent in another locale. */
export function switchLocalePath(pathname: string, from: Locale, to: Locale): string {
  // pathname is the *public* pathname
  let rest = pathname;
  if (from !== defaultLocale) rest = rest.replace(new RegExp(`^/${from}(?=/|$)`), "") || "/";
  const parts = rest.split("/").filter(Boolean);
  if (parts.length === 0) return href(to, "home");
  const first = parts[0];
  const internal =
    from === defaultLocale ? lvSegmentToInternal[first] : internalSegments.has(first) ? first : undefined;
  if (!internal) return href(to, "home");
  return href(to, internal as RouteKey, parts[1] ? decodeURIComponent(parts[1]) : undefined);
}
