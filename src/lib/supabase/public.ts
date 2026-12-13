import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, hasSupabase } from "@/lib/env";

let client: SupabaseClient | null = null;

/** Cookie-less client for reading published content. Safe inside `use cache` scopes. */
export function publicClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  client ??= createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
