import type { ProductWithRating } from "@/lib/data";

/**
 * Recently viewed products.
 *
 * Stored in localStorage (no sign-in needed, works for guests too) as a
 * most-recent-first list of full product snapshots, capped at
 * MAX_RECENTLY_VIEWED entries. Snapshots are kept small and are only used
 * to render the "Recently viewed" rail; prices/stock refresh the next time
 * the shopper opens the product page.
 */

export const RECENTLY_VIEWED_KEY = "ecommerce-recently-viewed";
export const MAX_RECENTLY_VIEWED = 8;
/** Dispatched on window whenever the list changes in this tab. */
export const RECENTLY_VIEWED_EVENT = "recently-viewed-updated";

function isValidSnapshot(value: unknown): value is ProductWithRating {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.slug === "string" &&
    typeof v.description === "string" &&
    typeof v.priceInPaise === "number" &&
    typeof v.category === "string" &&
    typeof v.imageUrl === "string" &&
    typeof v.stock === "number" &&
    typeof v.featured === "boolean" &&
    typeof v.averageRating === "number" &&
    typeof v.reviewCount === "number"
  );
}

function revive(raw: unknown): ProductWithRating | null {
  if (!isValidSnapshot(raw)) return null;
  const v = raw as unknown as Record<string, unknown>;
  return {
    ...(raw as ProductWithRating),
    createdAt:
      typeof v.createdAt === "string" ? new Date(v.createdAt) : new Date(0),
    updatedAt:
      typeof v.updatedAt === "string" ? new Date(v.updatedAt) : new Date(0),
  };
}

/** Read the stored list (most recent first). Safe to call during render. */
export function readRecentlyViewed(): ProductWithRating[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(revive)
      .filter((p): p is ProductWithRating => p !== null)
      .slice(0, MAX_RECENTLY_VIEWED);
  } catch {
    return [];
  }
}

/**
 * Record a product view: move it to the front of the list (de-duplicated),
 * cap the list, and notify listeners in this tab.
 */
export function recordProductView(product: ProductWithRating): void {
  if (typeof window === "undefined") return;
  try {
    const next = [
      product,
      ...readRecentlyViewed().filter((p) => p.id !== product.id),
    ].slice(0, MAX_RECENTLY_VIEWED);
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // localStorage unavailable (private mode, quota) — viewing still works.
  }
}

/** Clear the whole recently-viewed history and notify listeners. */
export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENTLY_VIEWED_KEY);
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // Ignore — nothing to clear.
  }
}
