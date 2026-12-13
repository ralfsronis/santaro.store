/**
 * Creates or promotes an administrator. There is no public sign-up and no default account:
 * this script (run by someone holding the service key) is the only way to grant the admin role.
 *
 *   npm run admin:create -- --email artist@example.com            # prompts for a password (hidden)
 *   npm run admin:create -- --email artist@example.com --invite   # e-mails an invite link instead
 *   npm run admin:create -- --email someone@example.com --demote  # removes admin rights
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (read from .env.local by the npm script).
 */
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

function fail(msg: string): never {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

// one interface for every prompt (works for a TTY and for piped input)
let muted = false;
const out = new Writable({
  write(chunk, _enc, cb) {
    if (!muted) process.stdout.write(chunk);
    cb();
  },
});
let rl: ReturnType<typeof createInterface> | null = null;
const lines: string[] = [];
const waiting: ((l: string) => void)[] = [];

function askHidden(question: string): Promise<string> {
  if (!rl) {
    rl = createInterface({ input: process.stdin, output: out, terminal: Boolean(process.stdin.isTTY) });
    rl.on("line", (l) => (waiting.length ? waiting.shift()!(l) : lines.push(l)));
  }
  process.stdout.write(question);
  muted = true;
  return new Promise((resolve) => {
    const done = (l: string) => {
      muted = false;
      process.stdout.write("\n");
      resolve(l);
    };
    if (lines.length) done(lines.shift()!);
    else waiting.push(done);
  });
}

function checkPassword(p: string) {
  if (p.length < 12) return "at least 12 characters";
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p)) return "upper- and lowercase letters and a digit";
  return null;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (e.g. in .env.local).");
  const email = value("email")?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Pass a valid --email.");

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // find an existing user (paged)
  let userId: string | undefined;
  for (let page = 1; !userId; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(error.message);
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (data.users.length < 200) break;
  }

  if (flag("demote")) {
    if (!userId) fail("No such user.");
    const { error } = await db.from("profiles").update({ role: "viewer" }).eq("id", userId);
    if (error) fail(error.message);
    console.log(`✔ ${email} is no longer an administrator.`);
    return;
  }

  if (!userId) {
    if (flag("invite")) {
      const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      const { data, error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/admin/auth/callback?next=/admin/update-password` });
      if (error) fail(error.message);
      userId = data.user.id;
      console.log(`✉ Invite sent to ${email}. The link lets them choose a password.`);
    } else {
      const password = await askHidden("New password: ");
      const problem = checkPassword(password);
      if (problem) fail(`Password needs ${problem}.`);
      if ((await askHidden("Repeat password: ")) !== password) fail("Passwords don't match.");
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) fail(error.message);
      userId = data.user.id;
    }
  }

  // the profile row is created by a trigger; upsert in case the user predates it
  const { error } = await db.from("profiles").upsert({ id: userId, role: "admin" }, { onConflict: "id" });
  if (error) fail(error.message);
  console.log(`✔ ${email} is an administrator. Sign in at /admin/login, then enable two-step verification under Security.`);
}

main()
  .then(() => rl?.close())
  .catch((e) => fail(e instanceof Error ? e.message : String(e)));
