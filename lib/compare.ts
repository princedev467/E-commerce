/**
 * Product comparison list.
 *
 * Kept in localStorage (no sign-in needed, works for guests too) as a
 * small list of product snapshots — just enough for the compare tray
 * thumbnails. The /compare page itself always re-reads price, rating
 * and stock from the database, so a stale snapshot can never show a
 * wrong price. The chosen ids also travel in the /compare?ids= URL,
 * so a comparison can be shared or bookmarked.
 */

export const COMPARE_KEY = "ecommerce-compare";
export const MAX_COMPARE = 4;
/** Dispatched on window whenever the list changes in this tab. */
export const COMPARE_EVENT = "compare-updated";

export interface CompareItem {
  id: number;
  name: string;
  imageUrl: string;
}

function isValidItem(value: unknown): value is CompareItem {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    Number.isInteger(v.id) &&
    v.id > 0 &&
    typeof v.name === "string" &&
    typeof v.imageUrl === "string"
  );
}

/** Read the stored list. Safe to call during render. */
export function readCompare(): CompareItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    return parsed
      .filter(isValidItem)
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

function writeCompare(items: CompareItem[]): CompareItem[] {
  const next = items.slice(0, MAX_COMPARE);
  try {
    if (next.length === 0) window.localStorage.removeItem(COMPARE_KEY);
    else window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(COMPARE_EVENT));
  } catch {
    // localStorage unavailable (private mode, quota) — comparing via
    // the /compare?ids= URL still works.
  }
  return next;
}

/**
 * Add a product to the comparison, or remove it if it is already
 * there. When the list is full and the product is new, nothing
 * changes and `full` is true so the button can explain why.
 */
export function toggleCompare(item: CompareItem): {
  items: CompareItem[];
  added: boolean;
  full: boolean;
} {
  const current = readCompare();
  if (current.some((entry) => entry.id === item.id)) {
    return {
      items: writeCompare(current.filter((entry) => entry.id !== item.id)),
      added: false,
      full: false,
    };
  }
  if (current.length >= MAX_COMPARE) {
    return { items: current, added: false, full: true };
  }
  return { items: writeCompare([...current, item]), added: true, full: false };
}

export function removeFromCompare(productId: number): CompareItem[] {
  return writeCompare(readCompare().filter((entry) => entry.id !== productId));
}

export function clearCompare(): void {
  writeCompare([]);
}

/** Replace the stored list (used to sync it with a shared /compare link). */
export function setCompare(items: CompareItem[]): void {
  writeCompare(items);
}

/**
 * Parse a /compare?ids=1,2,3 parameter into clean product ids:
 * positive integers only, de-duplicated, capped at MAX_COMPARE.
 */
export function parseCompareIds(param: string | undefined): number[] {
  if (!param) return [];
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const part of param.split(",")) {
    const id = Number(part.trim());
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= MAX_COMPARE) break;
  }
  return ids;
}

/** Shareable comparison URL for a set of product ids. */
export function compareHref(ids: number[]): string {
  return ids.length > 0 ? `/compare?ids=${ids.join(",")}` : "/compare";
}
