import type { Localized } from "@/lib/i18n/config";
import type { MediaImage } from "@/lib/media";

/** The slice of an artwork the gallery client components need. */
export type GalleryItem = {
  slug: string;
  href: string;
  title: Localized;
  caption: Localized;
  year: number | null;
  category: string | null;
  categoryName: Localized | null;
  collections: string[];
  availability: "available" | "sold" | "commission" | null;
  image: MediaImage;
  imageCount: number;
};
