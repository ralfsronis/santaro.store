/**
 * Builds responsive derivatives for the artwork photos imported from killarary.com.
 *
 * Input:  assets/source/killarary/images/*.jpg  (originals, kept untouched)
 * Output: public/art/<name>-<w>.avif|webp, public/art/<name>.jpg (original copy)
 *         src/content/image-manifest.json  (dimensions, dominant colour, blur placeholder)
 *
 * The originals published on killarary.com top out at 900px wide, so no upscaling happens:
 * widths larger than the source are skipped.
 */
import sharp from "sharp";
import { readdir, mkdir, copyFile, writeFile } from "node:fs/promises";
import path from "node:path";

const SRC = path.resolve("assets/source/killarary/images");
const OUT = path.resolve("public/art");
const MANIFEST = path.resolve("src/content/image-manifest.json");
const WIDTHS = [480, 900];

type Entry = {
  src: string;
  width: number;
  height: number;
  color: string;
  blur: string;
  widths: number[];
};

function hex(n: number) {
  return Math.round(n).toString(16).padStart(2, "0");
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const files = (await readdir(SRC)).filter((f) => f.endsWith(".jpg"));
  const manifest: Record<string, Entry> = {};

  for (const file of files) {
    const name = file.replace(/\.jpg$/, "");
    const input = path.join(SRC, file);
    const img = sharp(input);
    const meta = await img.metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    const widths = WIDTHS.filter((w) => w <= width);
    if (!widths.includes(width) && width < WIDTHS[WIDTHS.length - 1]) widths.push(width);

    for (const w of widths) {
      const resized = sharp(input).resize({ width: w, withoutEnlargement: true });
      await resized.clone().avif({ quality: 55, effort: 6 }).toFile(path.join(OUT, `${name}-${w}.avif`));
      await resized.clone().webp({ quality: 78, effort: 6 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    }
    await copyFile(input, path.join(OUT, `${name}.jpg`));

    const { dominant } = await sharp(input).stats();
    const color = `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`;
    const blurBuf = await sharp(input).resize(16).webp({ quality: 40 }).toBuffer();
    manifest[name] = {
      src: `/art/${name}`,
      width,
      height,
      color,
      blur: `data:image/webp;base64,${blurBuf.toString("base64")}`,
      widths: widths.sort((a, b) => a - b),
    };
    console.log(`✓ ${name} ${width}x${height} ${color}`);
  }

  await mkdir(path.dirname(MANIFEST), { recursive: true });
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`manifest: ${Object.keys(manifest).length} images`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
