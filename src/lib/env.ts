export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
};

/** True when the public Supabase connection is configured. Without it the site serves the bundled seed content read-only. */
export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseKey);
