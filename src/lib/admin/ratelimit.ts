import "server-only";
import { createHash } from "node:crypto";
import { clientIpHash } from "@/lib/security";
import { serviceClient } from "@/lib/supabase/service";

const WINDOW = 15 * 60;
export const emailKey = (email: string) => createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 32);

/** Per-IP and per-account limits on top of Supabase's own auth limits. */
export async function allow(kind: string, email: string | null, perIp: number, perAccount: number) {
  const db = serviceClient();
  const ip = await clientIpHash();
  const { data: a } = await db.rpc("rate_limit_hit", { p_key: `${kind}:ip:${ip}`, p_limit: perIp, p_window_seconds: WINDOW });
  if (!a) return false;
  if (!email) return true;
  const { data: b } = await db.rpc("rate_limit_hit", { p_key: `${kind}:acct:${emailKey(email)}`, p_limit: perAccount, p_window_seconds: WINDOW });
  return Boolean(b);
}

