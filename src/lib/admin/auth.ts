import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { serverClient } from "@/lib/supabase/server";

export type AdminContext = {
  db: Awaited<ReturnType<typeof serverClient>>;
  userId: string;
  email: string;
};

/**
 * Gate for every admin page and action. Verifies the session with Supabase (not just the
 * cookie), requires the explicit `admin` role and, once a TOTP factor is enrolled, AAL2.
 * RLS enforces the same rule again in the database.
 */
export const requireAdmin = cache(async function requireAdmin(): Promise<AdminContext> {
  await connection(); // per-request: never part of a prerendered shell
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect("/admin/login");

  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/admin/mfa");

  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) {
    await db.auth.signOut();
    redirect("/admin/login?e=role");
  }
  return { db, userId: auth.user.id, email: auth.user.email ?? "" };
});

/** Same check for server actions: throws instead of redirecting mid-mutation. */
export async function adminForAction(): Promise<AdminContext> {
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) throw new Error("Not signed in");
  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") throw new Error("Second factor required");
  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) throw new Error("Not allowed");
  return { db, userId: auth.user.id, email: auth.user.email ?? "" };
}

export async function logActivity(ctx: AdminContext, action: string, entity: string, entityId: string | null, summary?: string) {
  await ctx.db.from("activity_log").insert({ actor_id: ctx.userId, action, entity, entity_id: entityId, summary: summary?.slice(0, 280) ?? null });
}
