import type { MetadataRoute } from "next";
import { STORE } from "@/lib/store";

/**
 * Web app manifest (/manifest.webmanifest) — makes ShopSphere
 * installable on phones/desktops ("Add to Home screen") with the same
 * branding as the header logo. Icons are generated PNGs (app/icons/)
 * from the shared logo mark, so no binary image files live in the repo
 * and renaming/recolouring the store in lib/store.ts updates them.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${STORE.name} — ${STORE.tagline}`,
    short_name: STORE.name,
    description: STORE.description,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    lang: "en-IN",
    categories: ["shopping"],
    theme_color: STORE.themeColor,
    background_color: STORE.backgroundColor,
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/maskable-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "All Products",
        short_name: "Products",
        description: "Browse the full catalogue",
        url: "/products",
      },
      {
        name: "Search",
        short_name: "Search",
        description: "Search products",
        url: "/search",
      },
      {
        name: "Cart",
        short_name: "Cart",
        description: "View your cart",
        url: "/cart",
      },
    ],
  };
}
