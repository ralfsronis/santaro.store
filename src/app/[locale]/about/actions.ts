"use server";

import { randomUUID } from "node:crypto";
import { hasSupabase } from "@/lib/env";
import { ATTACHMENT_MAX, ATTACHMENT_TYPES, commissionSchema, type CommissionField, type CommissionState } from "@/lib/forms/commission";
import { clientIpHash, EXT, sniffType } from "@/lib/security";
import { serviceClient } from "@/lib/supabase/service";

const MIN_FILL_MS = 2500; // humans don't fill this form in under 2.5s
const MAX_FILL_MS = 1000 * 60 * 60 * 24;

export async function submitCommission(_prev: CommissionState, form: FormData): Promise<CommissionState> {
  // 1 · bot traps. Answer as if it worked so bots learn nothing.
  const honeypot = String(form.get("website") ?? "");
  if (honeypot) return { status: "success" };
  // The timer is set by JavaScript. Without it (no-JS browser) the message is kept but
  // flagged as unverified, instead of being dropped behind a fake "sent".
  const rawStart = String(form.get("started_at") ?? "");
  const unverified = rawStart === "";
  if (!unverified) {
    const elapsed = Date.now() - Number(rawStart);
    if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS) return { status: "success" };
  }

  // 2 · validate
  const parsed = commissionSchema.safeParse({
    name: form.get("name") ?? "",
    email: form.get("email") ?? "",
    projectType: form.get("projectType") ?? "",
    message: form.get("message") ?? "",
    budget: form.get("budget") ?? "",
    artwork: form.get("artwork") ?? "",
    consent: form.get("consent") ?? "",
    locale: form.get("locale") ?? "lv",
  });
  const fields: Partial<Record<CommissionField, string>> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as CommissionField;
      if (key && !fields[key]) fields[key] = issue.message.startsWith("form.") ? issue.message : `form.err.${key}`;
    }
  }

  const file = form.get("attachment");
  let attachment: { bytes: Uint8Array; type: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > ATTACHMENT_MAX) fields.attachment = "form.err.file";
    else {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = sniffType(bytes, ATTACHMENT_TYPES);
      if (!type) fields.attachment = "form.err.file";
      else attachment = { bytes, type };
    }
  }
  if (!parsed.success || Object.keys(fields).length) return { status: "invalid", fields };
  const data = parsed.data;

  if (!hasSupabase || !process.env.SUPABASE_SECRET_KEY) return { status: "error" };
  const db = serviceClient();

  // 3 · rate limit: 5 messages per hour per (hashed) IP
  const ipHash = await clientIpHash();
  const { data: allowed, error: rlError } = await db.rpc("rate_limit_hit", { p_key: `contact:${ipHash}`, p_limit: 5, p_window_seconds: 3600 });
  if (rlError) return { status: "error" };
  if (!allowed) return { status: "rate_limited" };

  // 4 · private attachment
  let attachmentPath: string | null = null;
  if (attachment) {
    const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${EXT[attachment.type]}`;
    const { error } = await db.storage.from("attachments").upload(path, attachment.bytes, { contentType: attachment.type, upsert: false });
    if (error) return { status: "error" };
    attachmentPath = path;
  }

  const message = data.artwork ? `[${data.artwork}]\n\n${data.message}` : data.message;
  const { error } = await db.from("contact_messages").insert({
    name: data.name,
    email: data.email,
    project_type: data.projectType,
    message,
    budget: data.budget ?? null,
    attachment_path: attachmentPath,
    locale: data.locale,
    ip_hash: ipHash,
    unverified,
  });
  if (error) return { status: "error" };

  await notify({ ...data, message }).catch(() => undefined); // inbox is the source of truth; e-mail is a courtesy
  return { status: "success" };
}

/** Optional e-mail ping via Resend, only when RESEND_API_KEY + CONTACT_NOTIFY_TO are set. Plain text only. */
async function notify(d: { name: string; email: string; projectType: string; message: string; budget?: string }) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_NOTIFY_TO;
  const from = process.env.CONTACT_NOTIFY_FROM;
  if (!key || !to || !from) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: d.email,
      subject: `New enquiry · ${d.projectType} · ${d.name}`.slice(0, 140),
      text: `${d.name} <${d.email}>\nType: ${d.projectType}\nBudget: ${d.budget ?? "—"}\n\n${d.message}\n\nOpen /admin/messages to reply.`,
    }),
    signal: AbortSignal.timeout(5000),
  });
}
