"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { env, hasSupabase } from "@/lib/env";
import { allow, emailKey } from "@/lib/admin/ratelimit";
import { serverClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";

export type AuthState = { error?: string; ok?: string; email?: string };

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/admin") && !s.startsWith("//") && !s.includes("\\") ? s : "/admin";
};

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!hasSupabase) return { error: "Supabase is not configured." };
  const parsed = z.object({ email: z.email(), password: z.string().min(1).max(200) }).safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Enter your e-mail and password." };
  const { email, password } = parsed.data;

  if (!(await allow("login", email, 20, 5))) return { error: "Too many attempts. Wait 15 minutes and try again.", email };

  const db = await serverClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "E-mail or password is incorrect.", email };

  // Only explicitly assigned administrators get in. Same message as a wrong password.
  const { data: profile } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "admin") {
    await db.auth.signOut();
    return { error: "E-mail or password is incorrect.", email };
  }
  await serviceClient().rpc("rate_limit_reset", { p_key: `login:acct:${emailKey(email)}` });

  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect(`/admin/mfa?next=${encodeURIComponent(safeNext(form.get("next")))}`);
  redirect(safeNext(form.get("next")));
}

export async function requestReset(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!hasSupabase) return { error: "Supabase is not configured." };
  const email = z.email().safeParse(form.get("email"));
  const generic = { ok: "If that address belongs to an administrator, a reset link is on its way." };
  if (!email.success) return { error: "Enter a valid e-mail." };
  if (!(await allow("reset", email.data, 10, 3))) return generic; // don't reveal limits per account either
  const db = await serverClient();
  await db.auth.resetPasswordForEmail(email.data, { redirectTo: `${env.siteUrl}/admin/auth/callback?next=/admin/update-password` });
  return generic;
}

export async function updatePassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({
      password: z
        .string()
        .min(12, "Use at least 12 characters.")
        .max(200)
        .regex(/[a-z]/, "Add a lowercase letter.")
        .regex(/[A-Z]/, "Add an uppercase letter.")
        .regex(/\d/, "Add a digit."),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { message: "The passwords don't match.", path: ["confirm"] })
    .safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid password." };
  const db = await serverClient();
  const { data: user } = await db.auth.getUser();
  if (!user.user) return { error: "The reset link has expired. Request a new one." };
  const { error } = await db.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };
  redirect("/admin");
}

export async function verifyMfa(_prev: AuthState, form: FormData): Promise<AuthState> {
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
  const db = await serverClient();
  const { data: user } = await db.auth.getUser();
  if (!user.user) redirect("/admin/login");
  if (!(await allow("mfa", user.user.email ?? user.user.id, 20, 6))) return { error: "Too many attempts. Wait 15 minutes." };
  const { data: factors } = await db.auth.mfa.listFactors();
  const factor = factors?.totp.find((f) => f.status === "verified");
  if (!factor) redirect("/admin");
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { error: "That code didn't work. Check the time on your phone and try again." };
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect("/admin/login");
}
