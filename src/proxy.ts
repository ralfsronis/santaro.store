import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { artworks as seedArtworks } from "@/content/seed-content";

/**
 * Public URLs:  /             /galerija/[slug]   /par-mani   /zurnals/[slug]     (LV, default)
 *               /en           /en/gallery/[slug] /en/about   /en/journal/[slug]  (EN)
 * Internally every page lives under app/[locale]/<english segment>.
 */
const LV_TO_INTERNAL: Record<string, string> = { galerija: "gallery", "par-mani": "about", zurnals: "journal" };
const INTERNAL_TO_LV: Record<string, string> = { gallery: "galerija", about: "par-mani", journal: "zurnals" };
const LOCALE_COOKIE = "kr-locale";

/**
 * Real 404s for unknown artwork / journal slugs. With Cache Components a page-level
 * notFound() runs after the shell has been sent (status 200 + noindex), so the check has
 * to happen here, before streaming. Published slugs are read with the public key (RLS
 * decides what is visible, including scheduled posts) and cached briefly in memory.
 */
type SlugKind = "gallery" | "journal";
const SLUG_TTL = 60_000;
const slugCache: Partial<Record<SlugKind, { at: number; slugs: Set<string> }>> = {};

function supabaseRest() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null; // demo mode: checked against the built-in content instead
  return async (query: string): Promise<{ slug: string }[] | null> => {
    try {
      const res = await fetch(`${url}/rest/v1/${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(1500) });
      return res.ok ? ((await res.json()) as { slug: string }[]) : null;
    } catch {
      return null; // fail open: never block a real page because the lookup hiccuped
    }
  };
}

const TABLE: Record<SlugKind, string> = { gallery: "artworks?select=slug&status=eq.published", journal: "blog_posts?select=slug" };

/** true / false, or null when it can't be decided here (then the page handles it). */
async function slugExists(kind: SlugKind, slug: string): Promise<boolean | null> {
  const rest = supabaseRest();
  // Demo mode (no Supabase): the built-in content is all there is, and it has no journal posts.
  if (!rest) return kind === "gallery" ? seedArtworks.some((a) => a.slug === slug) : false;
  const hit = slugCache[kind];
  if (hit && Date.now() - hit.at < SLUG_TTL && hit.slugs.has(slug)) return true; // fast path
  if (!hit || Date.now() - hit.at >= SLUG_TTL) {
    const rows = await rest(TABLE[kind]);
    if (rows) slugCache[kind] = { at: Date.now(), slugs: new Set(rows.map((r) => r.slug)) };
    if (rows?.some((r) => r.slug === slug)) return true;
  }
  // not in the list: ask for this one slug, so just-published work is never a false 404
  const one = await rest(`${TABLE[kind]}&slug=eq.${encodeURIComponent(slug)}`);
  if (!one) return null;
  if (one.length) slugCache[kind]?.slugs.add(slug);
  return one.length > 0;
}

/** Internal path (/lv/gallery/x) → rewrite target for unknown slugs, or null to continue. */
async function missingSlug(internal: string): Promise<string | null> {
  const [, locale, section, slug, extra] = internal.split("/");
  if ((section !== "gallery" && section !== "journal") || !slug || extra !== undefined) return null;
  let wanted: string;
  try {
    wanted = decodeURIComponent(slug);
  } catch {
    return `/${locale}/__not-found`;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(wanted)) return `/${locale}/__not-found`; // slugs can't look like this
  return (await slugExists(section, wanted)) === false ? `/${locale}/__not-found` : null;
}

async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const isPublicAdmin = path.startsWith("/admin/login") || path.startsWith("/admin/reset") || path.startsWith("/admin/auth");
  if (!data?.claims && !isPublicAdmin) {
    const to = request.nextUrl.clone();
    to.pathname = "/admin/login";
    to.search = "";
    return NextResponse.redirect(to);
  }
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  try {
    decodeURIComponent(pathname);
  } catch {
    return new NextResponse("Bad request", { status: 400 }); // malformed %-encoding
  }

  if (pathname.startsWith("/admin")) return refreshAdminSession(request);

  const parts = pathname.split("/").filter(Boolean);
  const first = parts[0];

  // canonical: LV is never prefixed
  if (first === "lv") {
    const to = request.nextUrl.clone();
    const rest = parts.slice(1);
    if (rest[0] && INTERNAL_TO_LV[rest[0]]) rest[0] = INTERNAL_TO_LV[rest[0]];
    to.pathname = "/" + rest.join("/");
    return NextResponse.redirect(to, 308);
  }

  if (first === "en") {
    const missing = await missingSlug(pathname);
    if (!missing) return NextResponse.next();
    const to = request.nextUrl.clone();
    to.pathname = missing;
    return NextResponse.rewrite(to);
  }

  // English segment without prefix (e.g. /gallery) → its Latvian URL
  if (first && INTERNAL_TO_LV[first]) {
    const to = request.nextUrl.clone();
    to.pathname = "/" + [INTERNAL_TO_LV[first], ...parts.slice(1)].join("/");
    return NextResponse.redirect(to, 308);
  }

  // Remember an explicit EN choice on the bare home page
  if (!first && request.cookies.get(LOCALE_COOKIE)?.value === "en") {
    const to = request.nextUrl.clone();
    to.pathname = "/en";
    return NextResponse.redirect(to, 307);
  }

  const to = request.nextUrl.clone();
  if (!first) to.pathname = "/lv";
  else if (LV_TO_INTERNAL[first]) to.pathname = "/lv/" + [LV_TO_INTERNAL[first], ...parts.slice(1)].join("/");
  else to.pathname = "/lv/" + parts.join("/"); // unknown → let the [locale] tree 404
  const missing = await missingSlug(to.pathname);
  if (missing) to.pathname = missing;
  return NextResponse.rewrite(to);
}

export const config = {
  matcher: [
    // everything except Next internals, API routes, metadata files and static assets
    "/((?!_next/|api/|favicon|icon|apple-icon|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|art/|brand/|fonts/|textures/|stage/|.*\\.[a-z0-9]+$).*)",
  ],
};
