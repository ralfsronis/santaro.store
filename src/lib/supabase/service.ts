import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/** Service-role client. Bypasses RLS: use only after server-side validation. */
export function serviceClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!env.supabaseUrl || !key) throw new Error("SUPABASE_SECRET_KEY is not configured");
  return createClient(env.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
