import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { absoluteUrl } from "@/lib/seo";

/**
 * /sitemap.xml — the public storefront pages plus every product and
 * category currently in the database, so search engines discover new
 * products without anyone editing a list by hand. Private/account
 * pages are deliberately left out (see app/robots.ts).
 *
 * Generated per request from the live catalogue. If the database is
 * not reachable yet, the static pages are still listed instead of
 * the sitemap failing.
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/search"), changeFrequency: "weekly", priority: 0.5 },
  ];

  try {
    const [products, categories] = await Promise.all([
      getProducts({ sort: "newest" }),
      getCategories(),
    ]);
    for (const category of categories) {
      entries.push({
        url: absoluteUrl(`/products?category=${encodeURIComponent(category)}`),
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
    for (const product of products) {
      entries.push({
        url: absoluteUrl(`/products/${product.id}`),
        lastModified: product.updatedAt ?? product.createdAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    // Database not set up/reachable yet — serve the static entries
    // above rather than erroring; products appear once it is.
  }

  return entries;
}
