import type { Metadata } from "next";
import { STORE } from "@/lib/store";

/**
 * SEO / share helpers — one place for the site's public base URL and the
 * metadata every page shares, so titles, Open Graph tags, the sitemap
 * and robots.txt can never drift apart.
 *
 * The base URL is configuration, never hardcoded: set
 * NEXT_PUBLIC_SITE_URL to the real production origin once it is known
 * (for example "https://shop.example.com"). Until then, Vercel's own
 * deployment variables are used when present, and local development
 * falls back to localhost.
 */

type SiteEnv = Record<string, string | undefined>;

/** Normalise a configured origin: add https:// if missing, drop any
 * trailing slash and path, and reject anything that is not a URL. */
function normaliseOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

/**
 * The site's public origin (no trailing slash), in priority order:
 * NEXT_PUBLIC_SITE_URL, then Vercel's production/deployment hostnames,
 * then localhost for development.
 */
export function getSiteUrl(env: SiteEnv = process.env): string {
  return (
    normaliseOrigin(env.NEXT_PUBLIC_SITE_URL) ??
    normaliseOrigin(env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normaliseOrigin(env.VERCEL_URL) ??
    "http://localhost:3000"
  );
}

/** Absolute URL for a site path ("/products/3") on the public origin. */
export function absoluteUrl(path: string, env: SiteEnv = process.env): string {
  return new URL(path, `${getSiteUrl(env)}/`).toString();
}

/**
 * Trim a description to a search-result friendly length on a word
 * boundary, collapsing whitespace first. Short text is returned as-is.
 */
export function truncateDescription(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Shared metadata for a page: title/description plus matching Open
 * Graph and Twitter cards and a canonical URL, all derived from the
 * same inputs so a shared link always shows what the page says.
 * `path` is the page's canonical path; `image` an optional absolute
 * or root-relative share image (the generated store image is the
 * default via app/opengraph-image.tsx).
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const summary = truncateDescription(description);
  const images = image ? [{ url: image, alt: title }] : undefined;
  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: STORE.name,
      title: `${title} · ${STORE.name}`,
      description: summary,
      url: path,
      locale: "en_IN",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${STORE.name}`,
      description: summary,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

/** The product fields structured data needs — all from the live row. */
export interface ProductSeoData {
  id: number;
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  priceInPaise: number;
  stock: number;
  averageRating: number;
  reviewCount: number;
}

/**
 * schema.org Product JSON-LD for a product page, built only from the
 * product's real database values (price in INR, live stock, rating
 * only when reviews exist — nothing invented).
 */
export function productJsonLd(product: ProductSeoData, env: SiteEnv = process.env) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: truncateDescription(product.description, 300),
    category: product.category,
    image: [product.imageUrl],
    url: absoluteUrl(`/products/${product.id}`, env),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/products/${product.id}`, env),
      priceCurrency: "INR",
      price: (product.priceInPaise / 100).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.averageRating.toFixed(1),
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };
}

/** JSON-LD serialised safely for a <script> tag (no `</script>` break-out). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
