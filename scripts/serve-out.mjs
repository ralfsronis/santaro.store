#!/usr/bin/env node
// Serves the static build (out/) the way Cloudflare does: /path → path.html or path/index.html,
// unknown paths → 404.html with status 404, headers from public/_headers ignored. Local preview only.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT || 3000);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".mp4": "video/mp4",
  ".webm": "video/webm", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json",
};
const file = async (p) => ((await stat(p).catch(() => null))?.isFile() ? p : null);

createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  const safe = normalize(path).replace(/^(\.\.[/\\])+/, "");
  const base = join(root, safe);
  const hit =
    (await file(base)) ?? (await file(`${base.replace(/\/$/, "")}.html`)) ?? (await file(join(base, "index.html")));
  const target = hit ?? join(root, "404.html");
  const body = await readFile(target).catch(() => "Not found");
  res.writeHead(hit ? 200 : 404, { "content-type": types[extname(target)] ?? "application/octet-stream" });
  res.end(body);
}).listen(port, () => console.log(`out/ on http://localhost:${port}`));
