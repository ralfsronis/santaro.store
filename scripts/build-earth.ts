/**
 * Bakes the textures for the Earth cherry from Natural Earth land polygons (public domain, via world-atlas).
 * The style mirrors Killa Rary's walls: flat saturated fills with a thick black ink outline.
 *
 * Output (public/textures):
 *   earth-color.webp     2048×1024  ocean + land + ink coastline
 *   earth-height.webp    1024×512   blurred land mask → displacement (raised continents)
 *   earth-normal.webp    2048×1024  tangent-space normal from height
 *   earth-rough.webp     1024×512   roughness (G channel): glossy ocean, satin land
 */
import sharp from "sharp";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve("public/textures");
const W = 2048;
const H = 1024;

async function main() {
  await mkdir(OUT, { recursive: true });
  const topo = JSON.parse(
    await readFile(path.resolve("node_modules/world-atlas/land-50m.json"), "utf8"),
  ) as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land);

  const projection = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
  const d = geoPath(projection)(land) ?? "";

  const svg = (fill: string, bg: string, stroke = "none", sw = 0) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${bg}"/><path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/></svg>`,
    );

  // 1. Land mask (white land on black)
  const mask = await sharp(svg("#fff", "#000")).greyscale().raw().toBuffer();

  // 2. Height: blurred mask gives soft slopes; slight extra blur on a second pass gives "inflated vinyl" relief
  const heightBuf = await sharp(svg("#fff", "#000")).greyscale().blur(5).raw().toBuffer();
  await sharp(heightBuf, { raw: { width: W, height: H, channels: 1 } })
    .resize(1024, 512)
    .webp({ quality: 85 })
    .toFile(path.join(OUT, "earth-height.webp"));

  // 3. Colour: ocean blue with a faint latitude falloff, acid-green land, thick ink coastline
  const ocean = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    const lat = Math.abs(y / H - 0.5) * 2; // 0 at equator → 1 at poles
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const k = 1 - lat * 0.25;
      ocean[i] = Math.round(0x1b * k);
      ocean[i + 1] = Math.round(0x4f * k + 10 * (1 - lat));
      ocean[i + 2] = Math.round(0xd8 * k + 20 * (1 - lat));
    }
  }
  const landLayer = await sharp(svg("#35d16a", "none", "#171512", 9)).png().toBuffer();
  const highlight = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="${d}" fill="none" stroke="#9cf0b6" stroke-width="3" transform="translate(-3,-3)" opacity="0.65"/></svg>`,
    ),
  )
    .png()
    .toBuffer();
  await sharp(ocean, { raw: { width: W, height: H, channels: 3 } })
    .composite([{ input: landLayer }, { input: highlight }])
    .webp({ quality: 86 })
    .toFile(path.join(OUT, "earth-color.webp"));

  // 4. Normal map from height (Sobel)
  const hb = heightBuf;
  const normal = Buffer.alloc(W * H * 3);
  const strength = 2.2;
  const at = (x: number, y: number) => hb[((y + H) % H) * W + ((x + W) % W)] / 255;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx =
        (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) *
        strength;
      const dy =
        (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) *
        strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * W + x) * 3;
      normal[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      normal[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      normal[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
    }
  }
  await sharp(normal, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 90 })
    .toFile(path.join(OUT, "earth-normal.webp"));

  // 5. Roughness: ocean 0.12, land 0.5 (G channel for three.js)
  const rough = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const r = 30 + (mask[i] / 255) * 98;
    rough[i * 3] = r;
    rough[i * 3 + 1] = r;
    rough[i * 3 + 2] = r;
  }
  await sharp(rough, { raw: { width: W, height: H, channels: 3 } })
    .resize(1024, 512)
    .webp({ quality: 80 })
    .toFile(path.join(OUT, "earth-rough.webp"));

  console.log("earth textures written");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
