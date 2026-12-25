export const dynamic = "force-static";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Killa Rary",
    short_name: "Killa Rary",
    description: "Graffiti artist · Rīga, Latvia",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#ff3417",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
