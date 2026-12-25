import type { NextConfig } from "next";

/**
 * Fully static site (`out/`), hosted on Cloudflare. No server, no database:
 * content lives in the repository and every push rebuilds the site.
 * Response headers (security, caching) are in public/_headers — `headers()` doesn't apply to exports.
 */
const nextConfig: NextConfig = {
  output: "export",
  poweredByHeader: false,
  experimental: {
    globalNotFound: true,
    optimizePackageImports: ["three"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { unoptimized: true },
};

export default nextConfig;
