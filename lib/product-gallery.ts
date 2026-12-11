import type { Product } from "@/db/schema";

/**
 * Ordered, de-duplicated image list for the product-page gallery:
 * the main catalogue image first, then any extra gallery views the
 * admin/seed saved. When no extra views are stored and the main image
 * is an Unsplash (imgix) URL, detail crops of the same photo are
 * derived so the gallery still has more than one view; other hosts
 * simply show the single main image.
 */
export function getProductGalleryImages(
  product: Pick<Product, "imageUrl" | "galleryImageUrls">
): string[] {
  const stored = (product.galleryImageUrls ?? []).filter(
    (url): url is string => typeof url === "string" && url.trim().length > 0
  );
  const images = [product.imageUrl, ...stored];

  if (stored.length === 0) {
    images.push(...derivedDetailCrops(product.imageUrl));
  }

  return [...new Set(images)];
}

function derivedDetailCrops(imageUrl: string): string[] {
  try {
    const url = new URL(imageUrl);
    if (url.hostname !== "images.unsplash.com") return [];
    const crop = (params: Record<string, string>) => {
      const u = new URL(imageUrl);
      u.searchParams.set("w", "1200");
      u.searchParams.set("fit", "crop");
      for (const [key, value] of Object.entries(params)) {
        u.searchParams.set(key, value);
      }
      return u.toString();
    };
    return [
      crop({ h: "1200", crop: "entropy" }),
      crop({ h: "900", crop: "top" }),
      crop({ h: "900", crop: "bottom" }),
    ];
  } catch {
    return [];
  }
}
