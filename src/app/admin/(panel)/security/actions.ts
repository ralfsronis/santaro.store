"use server";

import { createClient } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { z } from "zod";
import { adminForAction, logActivity } from "@/lib/admin/auth";
import { allow } from "@/lib/admin/ratelimit";
import { env } from "@/lib/env";

export type SecState = { error?: string; ok?: string };

const strong = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(200)
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/\d/, "Add a digit.");

/**
 * Checks the current password with a throwaway client so the admin's own session
 * (and its MFA level) is left untouched.
 */
async function currentPasswordOk(email: string, password: string) {
  const probe = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await probe.auth.signInWithPassword({ email, password });
  if (data.session) await probe.auth.signOut({ scope: "local" });
  return !error;
}

export async function changePassword(_prev: SecState, form: FormData): Promise<SecState> {
  const ctx = await adminForAction();
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password."), password: strong, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The new passwords don't match.", path: ["confirm"] })
    .refine((v) => v.password !== v.current, { message: "Pick a password you haven't used here.", path: ["password"] })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!(await allow("pwchange", ctx.email, 10, 5))) return { error: "Too many attempts. Wait 15 minutes." };
  if (!(await currentPasswordOk(ctx.email, parsed.data.current))) return { error: "Current password is wrong." };
  const { error } = await ctx.db.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };
  await logActivity(ctx, "changed", "password", ctx.userId);
  return { ok: "Password changed." };
}

export type Enrolment = { factorId: string; qr: string; secret: string } | { error: string };

export async function startTotp(): Promise<Enrolment> {
  const ctx = await adminForAction();
  // Drop unfinished enrolments so retries don't pile up.
  const { data: f } = await ctx.db.auth.mfa.listFactors();
  for (const u of f?.all.filter((x) => x.status === "unverified") ?? []) await ctx.db.auth.mfa.unenroll({ factorId: u.id });
  const { data, error } = await ctx.db.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}` });
  if (error || !data) return { error: error?.message ?? "Could not start enrolment." };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function confirmTotp(factorId: string, code: string): Promise<SecState> {
  const ctx = await adminForAction();
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code." };
  if (!(await allow("mfa", ctx.email, 20, 6))) return { error: "Too many attempts. Wait 15 minutes." };
  const { error } = await ctx.db.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: "That code didn't work. Check the time on your phone and try again." };
  await logActivity(ctx, "enabled", "mfa", ctx.userId);
  refresh();
  return { ok: "Two-step sign-in is on. You'll be asked for a code at every sign-in." };
}

export async function removeTotp(factorId: string): Promise<SecState> {
  const ctx = await adminForAction(); // already requires AAL2 when a factor is active
  const { data: f } = await ctx.db.auth.mfa.listFactors();
  const verified = f?.totp.filter((x) => x.status === "verified") ?? [];
  if (!verified.some((x) => x.id === factorId)) return { error: "Unknown factor." };
  const { error } = await ctx.db.auth.mfa.unenroll({ factorId });
  if (error) return { error: error.message };
  await logActivity(ctx, "disabled", "mfa", ctx.userId);
  refresh();
  return { ok: "Authenticator removed." };
}
