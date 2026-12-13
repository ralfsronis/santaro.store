"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fallbackUrl, srcSet, type MediaImage } from "@/lib/media";
import { t, type Locale } from "@/lib/i18n/config";

type Props = {
  image: MediaImage;
  locale: Locale;
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  fit?: "cover" | "contain";
  /** Keeps the original aspect ratio (default) or fills the parent. */
  fill?: boolean;
  viewTransitionName?: string;
  style?: CSSProperties;
};

/**
 * <picture> with AVIF → WebP → JPEG, intrinsic aspect ratio (no layout shift), the painting's
 * dominant colour as the skeleton and a blurred preview that fades into the full image.
 */
export function ArtImage({ image, locale, sizes, priority, className = "", imgClassName = "", fit = "cover", fill, viewTransitionName, style }: Props) {
  // priority (above-the-fold) images are visible from the first paint; only lazy ones fade in
  const [loaded, setLoaded] = useState(Boolean(priority));
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, []);
  const alt = t(image.alt, locale);
  return (
    <span
      className={`img-frame block ${fill ? "h-full w-full" : ""} ${className}`}
      data-loaded={loaded}
      style={{
        aspectRatio: fill ? undefined : `${image.width} / ${image.height}`,
        ["--frame-color" as string]: image.color ?? undefined,
        viewTransitionName,
        ...style,
      }}
    >
      {/* 16px inline blur placeholder (data URL); images are pre-sized AVIF/WebP from scripts/build-images.ts and the admin pipeline */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image.blur && !loaded && <img src={image.blur} alt="" className="img-blur" />}
      <picture>
        <source type="image/avif" srcSet={srcSet(image, "avif")} sizes={sizes} />
        <source type="image/webp" srcSet={srcSet(image, "webp")} sizes={sizes} />
        <img
          ref={ref}
          src={fallbackUrl(image)}
          alt={alt}
          width={image.width}
          height={image.height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`relative block h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"} ${imgClassName}`}
        />
      </picture>
    </span>
  );
}
