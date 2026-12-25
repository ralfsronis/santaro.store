export const env = {
  // Canonical origin for metadata, sitemap and share images. Set NEXT_PUBLIC_SITE_URL in the
  // Cloudflare build settings (e.g. https://killa-rary.pages.dev, later https://killarary.com).
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
};
