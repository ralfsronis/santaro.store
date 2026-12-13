/**
 * Renders the live 3D scene (/?poster=1) to transparent stills used as the instant first paint
 * and the no-WebGL fallback: public/stage/poster-{landscape,portrait}.{avif,webp}.
 * Usage: start the app (npm run dev / start), then `npm run poster` (BASE_URL to override).
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "public/stage";
const SHOTS = [
  { name: "landscape", width: 1600, height: 1000 },
  { name: "portrait", width: 780, height: 1600 },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const labels: Record<string, unknown> = {};
  const browser = await chromium.launch({
    // CHROMIUM_PATH lets CI or sandboxes point at a preinstalled browser
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  for (const s of SHOTS) {
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 });
    await page.goto(`${BASE}/?poster=1`, { waitUntil: "networkidle" });
    await page.waitForSelector("canvas", { timeout: 30_000 });
    // keep only the canvas: type layers stay live DOM on the real page
    await page.addStyleTag({
      content: `html,body{background:transparent!important} body *{visibility:hidden!important} canvas,canvas *{visibility:visible!important} .grain::after,.grain::before{display:none!important}`,
    });
    await page.waitForTimeout(8000); // textures + first frames on a software GPU
    // label anchors (under each cherry), in poster pixels, for the no-WebGL fallback
    // (plain data in, plain data out: tsx's helper functions don't exist in the page)
    const sc = (await page.evaluate("window.__krScreen")) as Record<"world" | "character", { x: number; y: number; r: number }>;
    const at = (k: "world" | "character") => ({ x: Math.round(sc[k].x), y: Math.round(sc[k].y + sc[k].r * 1.02) });
    labels[s.name] = { width: s.width, height: s.height, world: at("world"), character: at("character") };
    const png = await page.locator("canvas").first().screenshot({ omitBackground: true });
    const img = sharp(png);
    await img.clone().webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/poster-${s.name}.webp`);
    await img.clone().avif({ quality: 55, effort: 6 }).toFile(`${OUT}/poster-${s.name}.avif`);
    console.log(`poster-${s.name}: ${s.width}x${s.height}`);
    await page.close();
  }
  await browser.close();
  await writeFile("src/content/poster-labels.json", JSON.stringify(labels, null, 2) + "\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
