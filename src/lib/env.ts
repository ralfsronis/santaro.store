export const env = {
  // Without NEXT_PUBLIC_SITE_URL, fall back to the host's own address (Render, then Vercel) so a
  // zero-config deploy still gets correct canonical/OG/sitemap URLs. Only server code reads this.
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000"
  ).replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
};

/** True when the public Supabase connection is configured. Without it the site serves the bundled seed content read-only. */
export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseKey);
