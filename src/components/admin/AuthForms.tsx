"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { requestReset, signIn, updatePassword, verifyMfa, type AuthState } from "@/app/admin/(auth)/actions";
import { Button, Field, inputCls, Notice } from "./ui";

const init: AuthState = {};

/**
 * `params` streams in the URL-dependent bits (notice, hidden `next`). The form itself is in
 * the static shell and is rendered once, so nothing typed before streaming finishes is lost.
 */
export function LoginForm({ params }: { params?: ReactNode }) {
  const [state, action, pending] = useActionState(signIn, init);
  return (
    <form action={action} className="grid gap-4">
      <h1 className="text-[22px] font-semibold">Sign in</h1>
      {params}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="E-mail">
        <input name="email" type="email" autoComplete="username" required className={inputCls} defaultValue={state.email} key={state.email} autoFocus={!state.email} />
      </Field>
      <Field label="Password">
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} autoFocus={Boolean(state.email)} />
      </Field>
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <Link href="/admin/reset" className="text-[14px] text-ink-2 underline underline-offset-4">
        Forgot password?
      </Link>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(requestReset, init);
  return (
    <form action={action} className="grid gap-4">
      <h1 className="text-[22px] font-semibold">Reset password</h1>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok ? (
        <Notice tone="ok">{state.ok}</Notice>
      ) : (
        <>
          <Field label="E-mail">
            <input name="email" type="email" autoComplete="username" required className={inputCls} autoFocus />
          </Field>
          <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</Button>
        </>
      )}
      <Link href="/admin/login" className="text-[14px] text-ink-2 underline underline-offset-4">
        Back to sign in
      </Link>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, init);
  return (
    <form action={action} className="grid gap-4">
      <h1 className="text-[22px] font-semibold">Choose a new password</h1>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="New password" hint="12+ characters, upper + lower case, a digit">
        <input name="password" type="password" autoComplete="new-password" required minLength={12} className={inputCls} autoFocus />
      </Field>
      <Field label="Repeat password">
        <input name="confirm" type="password" autoComplete="new-password" required className={inputCls} />
      </Field>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save password"}</Button>
    </form>
  );
}

export function MfaForm({ params }: { params?: ReactNode }) {
  const [state, action, pending] = useActionState(verifyMfa, init);
  return (
    <form action={action} className="grid gap-4">
      <h1 className="text-[22px] font-semibold">Two-step verification</h1>
      <p className="text-[14px] text-ink-2">Enter the 6-digit code from your authenticator app.</p>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {params}
      <Field label="Code">
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          className={`${inputCls} text-center font-mono text-[22px] tracking-[0.4em]`}
          autoFocus
        />
      </Field>
      <Button type="submit" disabled={pending}>{pending ? "Checking…" : "Verify"}</Button>
    </form>
  );
}
