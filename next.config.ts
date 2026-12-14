import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Sellers may paste image URLs from any HTTPS host (or upload via
    // Cloudinary), so product images are not limited to one CDN.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
