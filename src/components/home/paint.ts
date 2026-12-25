/**
 * The "world behind the lens": one of the artist's walls with KILLA RARY painted on it as
 * block letters. It is drawn once into a 2D canvas (per world / per resize) and used three ways:
 * as the WebGL lens texture (sampled in screen space, so the letters line up with the faint
 * wordmark underneath), as the CSS-masked lens when WebGL is unavailable, and full-screen after
 * the dive. One set of pixels for all three keeps every transition seamless.
 */

export type Glyph = { ch: string; left: number; top: number }; // CSS px, relative to the hero
export type Layout = { glyphs: Glyph[]; fontSize: number; width: number; height: number };

export const FACE = "#faf9f6";
export const SIDE = "#ff3417";
export const SIDE_DARK = "#b51a06";
export const INK = "#171512";
const FONT = '"Archivo Black", "Arial Black", sans-serif';

/** Reads where every letter of the (faint) wordmark sits, so the painted copy lands exactly on it. */
export function measureWordmark(hero: HTMLElement, wordmark: HTMLElement): Layout {
  const origin = hero.getBoundingClientRect();
  const fontSize = parseFloat(getComputedStyle(wordmark).fontSize);
  const glyphs: Glyph[] = [];
  for (const span of wordmark.querySelectorAll<HTMLElement>("[data-ch]")) {
    const r = span.getBoundingClientRect();
    glyphs.push({ ch: (span.dataset.ch ?? "").toUpperCase(), left: r.left - origin.left, top: r.top - origin.top });
  }
  return { glyphs, fontSize, width: origin.width, height: origin.height };
}

export function paintWorld(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  layout: Layout,
  dpr: number,
  focal: [number, number] = [0.5, 0.5],
) {
  const W = Math.max(1, Math.round(layout.width * dpr));
  const H = Math.max(1, Math.round(layout.height * dpr));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // the wall, cover-fitted around its focal point
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  const dx = Math.min(0, Math.max(W - dw, W / 2 - focal[0] * dw));
  const dy = Math.min(0, Math.max(H - dh, H / 2 - focal[1] * dh));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);

  // soften the (web-sized) photo a touch and pull the eye to the letters
  const vignette = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.2, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  vignette.addColorStop(0, "rgba(23,21,18,0)");
  vignette.addColorStop(1, "rgba(23,21,18,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // block letters: cast shadow → extrusion → outlined face
  ctx.scale(dpr, dpr);
  const fs = layout.fontSize;
  ctx.font = `400 ${fs}px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  const ascent = ctx.measureText("KR").fontBoundingBoxAscent || fs * 0.88;
  const depth = fs * 0.075;
  const steps = Math.max(6, Math.round(depth / 1.2));
  const outline = fs * 0.09; // drawn centred, so 0.045em shows outside the face

  const each = (fn: (g: Glyph, x: number, y: number) => void) => {
    for (const g of layout.glyphs) if (g.ch.trim()) fn(g, g.left, g.top + ascent);
  };

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = fs * 0.22;
  ctx.shadowOffsetX = fs * 0.05;
  ctx.shadowOffsetY = fs * 0.16;
  ctx.fillStyle = INK;
  each((g, x, y) => ctx.fillText(g.ch, x + depth, y + depth));
  ctx.restore();

  // extrusion, far to near: an inked back edge, then the red sides (darker towards the back)
  for (let i = steps; i >= 1; i--) {
    const k = (i / steps) * depth;
    const color = i === steps ? INK : i > steps * 0.55 ? SIDE_DARK : SIDE;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = i === steps ? outline : outline * 0.8;
    each((g, x, y) => {
      ctx.strokeText(g.ch, x + k * 0.6, y + k);
      ctx.fillText(g.ch, x + k * 0.6, y + k);
    });
  }
  // the face: ink outline, then cream fill
  ctx.lineWidth = outline;
  ctx.strokeStyle = INK;
  each((g, x, y) => ctx.strokeText(g.ch, x, y));
  ctx.fillStyle = FACE;
  each((g, x, y) => ctx.fillText(g.ch, x, y));
}

const cache = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = cache.get(src);
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    cache.set(src, p);
  }
  return p;
}
