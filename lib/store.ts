/**
 * Single source of truth for store branding, so the name/tagline are never
 * hardcoded in more than one place (header, footer, loader, metadata).
 */
export const STORE = {
  /** Wordmark split for the two-tone logo: "Shop" + "Sphere". */
  nameLead: "Shop",
  nameAccent: "Sphere",
  name: "ShopSphere",
  tagline: "Everything you love, delivered to your door",
  description:
    "A full-stack e-commerce application built with Next.js, TypeScript, Drizzle ORM, PostgreSQL and Cloudinary.",
  /** Brand colours shared by the logo, PWA manifest/icons and theme. */
  themeColor: "#4f46e5",
  themeColorAccent: "#7c3aed",
  backgroundColor: "#f8fafc",
} as const;

/** Custom event fired when the wishlist changes, so the header badge stays live. */
export const WISHLIST_CHANGED_EVENT = "wishlist-changed";
