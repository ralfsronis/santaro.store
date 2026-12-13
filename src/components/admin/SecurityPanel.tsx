"use client";

import { useActionState, useState, useTransition } from "react";
import { changePassword, confirmTotp, removeTotp, startTotp, type SecState } from "@/app/admin/(panel)/security/actions";
import { Button, Card, Field, inputCls, Notice } from "./ui";

type Factor = { id: string; name: string; created: string };

export function MfaCard({ factors }: { factors: Factor[] }) {
  const [enrol, setEnrol] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<SecState>({});
  const [pending, start] = useTransition();

  return (
    <Card title="Two-step sign-in (authenticator app)">
      <p className="-mt-2 mb-4 max-w-prose text-[14px] text-ink-2">
        Adds a 6-digit code from an app such as 1Password, Google Authenticator or Aegis to every sign-in. Recommended: the admin can change the whole public site.
      </p>
      {factors.length > 0 && (
        <ul className="mb-4 grid gap-2">
          {factors.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-soot/10 px-3 py-2 text-[14px]">
              <span>
                <span className="mr-2 inline-block size-2 rounded-full bg-green" aria-hidden />
                {f.name} <span className="text-ink-3">· added {f.created}</span>
              </span>
              <Button
                tone="danger"
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm("Remove this authenticator? Sign-in will need only the password.")) return;
                  start(async () => setMsg(await removeTotp(f.id)));
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {!factors.length && !enrol && (
        <Button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await startTotp();
              if ("error" in r) setMsg({ error: r.error });
              else {
                setEnrol(r);
                setMsg({});
              }
            })
          }
        >
          Set up authenticator
        </Button>
      )}
      {enrol && !factors.length && (
        <form
          className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-start"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await confirmTotp(enrol.factorId, code.replace(/\s/g, ""));
              setMsg(r);
              if (r.ok) setEnrol(null);
            });
          }}
        >
          {/* Supabase returns the QR as an SVG data URL generated server-side */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrol.qr} alt="QR code for your authenticator app" width={200} height={200} className="rounded-lg border border-soot/10 bg-white p-2" />
          <div className="grid gap-3">
            <ol className="list-decimal pl-5 text-[14px] text-ink-2">
              <li>Scan the code with your authenticator app.</li>
              <li>
                Can&apos;t scan? Enter this key: <code className="break-all rounded bg-paper-2 px-1.5 py-0.5 text-[13px]">{enrol.secret}</code>
              </li>
              <li>Type the 6-digit code the app shows.</li>
            </ol>
            <Field label="Code">
              <input className={`${inputCls} max-w-40 tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? "Checking…" : "Turn on"}
              </Button>
              <Button type="button" tone="ghost" onClick={() => setEnrol(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </form>
      )}
      {(msg.error || msg.ok) && <div className="mt-4">{msg.error ? <Notice tone="error">{msg.error}</Notice> : <Notice tone="ok">{msg.ok}</Notice>}</div>}
    </Card>
  );
}

export function PasswordCard() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <Card title="Change password">
      <form action={action} className="grid max-w-md gap-4">
        <Field label="Current password">
          <input name="current" type="password" autoComplete="current-password" required className={inputCls} />
        </Field>
        <Field label="New password" hint="12+ characters, upper & lower case, a digit">
          <input name="password" type="password" autoComplete="new-password" required minLength={12} className={inputCls} />
        </Field>
        <Field label="Repeat new password">
          <input name="confirm" type="password" autoComplete="new-password" required className={inputCls} />
        </Field>
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Change password"}
          </Button>
        </div>
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.ok && <Notice tone="ok">{state.ok}</Notice>}
      </form>
    </Card>
  );
}
