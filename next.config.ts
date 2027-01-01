import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Sellers may paste image URLs from any HTTPS host (or upload via
    // Cloudinary), so product images are not limited to one CDN.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async headers() {
    return [
      {
        // The service worker must never be cached by the browser/CDN,
        // or shoppers would keep running an old offline policy.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
