import { connection } from "next/server";
import { publicClient } from "@/lib/supabase/public";

/**
 * Liveness for the host (Render health check) and the keep-warm workflow.
 * The web check never depends on the database, so a Supabase hiccup can't make the host
 * restart or fail a deploy. The database is touched at most every 10 minutes: enough to
 * count as activity for the free Supabase plan, cheap enough for frequent health checks.
 */
const DB_TTL = 10 * 60_000;
let last: { at: number; db: "ok" | "down" } | null = null;

async function database(): Promise<"ok" | "down" | "off"> {
  const db = publicClient();
  if (!db) return "off"; // seed-content mode
  if (last && Date.now() - last.at < DB_TTL) return last.db;
  const { error } = await db.from("site_settings").select("key").limit(1).abortSignal(AbortSignal.timeout(5000));
  last = { at: Date.now(), db: error ? "down" : "ok" };
  return last.db;
}

export async function GET() {
  await connection(); // always answer at request time, never from the build
  let db: Awaited<ReturnType<typeof database>>;
  try {
    db = await database();
  } catch {
    db = "down";
  }
  return Response.json({ ok: true, db }, { headers: { "Cache-Control": "no-store" } });
}
