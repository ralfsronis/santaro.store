"use client";

import { useStage } from "./store";

/**
 * Pre-rendered still of the 3D scene (scripts/render-poster.ts). It is the first thing
 * visitors see and the fallback when WebGL is unavailable; it cross-fades away once the
 * live scene has drawn its first frames.
 */
export function HomePoster() {
  const ready = useStage((s) => s.ready);
  return (
    <picture
      className="pointer-events-none absolute inset-0 z-[5] block transition-opacity duration-700 ease-[var(--ease-out)]"
      style={{ opacity: ready ? 0 : 1 }}

    >
      <source media="(orientation: portrait)" type="image/avif" srcSet="/stage/poster-portrait.avif" />
      <source media="(orientation: portrait)" type="image/webp" srcSet="/stage/poster-portrait.webp" />
      <source type="image/avif" srcSet="/stage/poster-landscape.avif" />
      <img
        src="/stage/poster-landscape.webp"
        alt=""
        fetchPriority="high"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </picture>
  );
}
