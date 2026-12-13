import Link from "next/link";
import { ArtImage } from "@/components/ui/ArtImage";
import type { Locale } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";

/** A small stack of canvases that fans out on hover/focus — used for the collectors collection. */
export function CardStack({ images, href, label, locale }: { images: MediaImage[]; href: string; label: string; locale: Locale }) {
  const shown = images.slice(0, 4);
  return (
    <Link href={href} aria-label={label} className="group relative block h-[150px] w-[150px] shrink-0 sm:h-[200px] sm:w-[200px]">
      {shown.map((img, i) => {
        const rest = (i - (shown.length - 1) / 2) * 4;
        const spread = (i - (shown.length - 1) / 2) * 26;
        return (
          <span
            key={img.id}
            className="absolute inset-0 origin-bottom transition-transform duration-500 ease-[var(--ease-out)] motion-reduce:transition-none"
            style={{
              transform: `rotate(var(--r)) translateX(var(--x))`,
              ["--r" as string]: `${rest}deg`,
              ["--x" as string]: "0px",
              zIndex: i,
            }}
          >
            <span
              className="block h-full w-full transition-transform duration-500 ease-[var(--ease-out)] group-hover:[transform:rotate(var(--sr))_translateX(var(--sx))] group-focus-visible:[transform:rotate(var(--sr))_translateX(var(--sx))]"
              style={{ ["--sr" as string]: `${spread * 0.35}deg`, ["--sx" as string]: `${spread * 1.6}px` }}
            >
              <ArtImage image={img} locale={locale} sizes="200px" fill priority={i === shown.length - 1} className="rounded-xl border-4 border-paper shadow-[0_8px_24px_-12px_rgba(23,21,18,0.5)]" />
            </span>
          </span>
        );
      })}
    </Link>
  );
}
