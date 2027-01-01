import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * /robots.txt — the public storefront is crawlable; account, panel,
 * checkout, order and API routes are not (they are private or need a
 * sign-in anyway). Points crawlers at the sitemap on the configured
 * site origin (lib/seo.ts — never a hardcoded domain).
 */
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account",
        "/admin",
        "/buyer",
        "/seller",
        "/cart",
        "/checkout",
        "/orders",
        "/wishlist",
        "/offline",
        "/signin",
        "/signup",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
