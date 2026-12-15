export const env = {
  // On Vercel, fall back to the project's production domain so a zero-config import still gets correct canonical/OG/sitemap URLs.
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000"
  ).replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
};

/** True when the public Supabase connection is configured. Without it the site serves the bundled seed content read-only. */
export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseKey);
