/**
 * Shared catalogue pagination rules — one place decides the page size
 * and how page numbers are parsed, clamped and linked, so All Products
 * (/products), the dedicated search page (/search) and the products API
 * never drift apart. Pure helpers only; the database work lives in
 * lib/data (getProductsPage).
 */

/**
 * Products per catalogue page: four full rows at the widest grid
 * density (5 cards per row), so pages never end on a ragged row on
 * desktop and the first paint stays light as the catalogue grows.
 */
export const CATALOGUE_PAGE_SIZE = 20;

/** Largest page size the products API will serve in one response. */
export const MAX_PAGE_SIZE = 60;

/**
 * Parse a ?page= value. Anything that is not a positive whole number
 * (missing, text, 0, negative, fractional) means page 1; a page past
 * the end is clamped later, once the total is known.
 */
export function parsePageParam(value: string | undefined): number {
  if (!value) return 1;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

/** How many pages a result set spans (always at least 1). */
export function totalPagesFor(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 1;
  return Math.ceil(total / pageSize);
}

/** Bring a requested page inside 1..totalPages. */
export function clampPage(page: number, totalPages: number): number {
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(Math.floor(page), Math.max(1, totalPages));
}

/**
 * The 1-based "showing X–Y of Z" range for a page. An empty result
 * set reports 0–0 so the UI can hide the summary instead of showing
 * a nonsense range.
 */
export function pageRange(
  page: number,
  pageSize: number,
  total: number
): { from: number; to: number } {
  if (total <= 0) return { from: 0, to: 0 };
  const from = (page - 1) * pageSize + 1;
  return { from, to: Math.min(total, page * pageSize) };
}

export type PageWindowItem = number | "ellipsis";

/**
 * Page numbers to render in the pagination bar: first and last page
 * always, the current page with one neighbour either side, and an
 * ellipsis wherever a run of pages is skipped. Short page counts
 * render in full. E.g. page 6 of 20 → 1 … 5 6 7 … 20.
 */
export function pageWindow(
  currentPage: number,
  totalPages: number
): PageWindowItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  const window: PageWindowItem[] = [];
  for (const page of sorted) {
    const previous = window[window.length - 1];
    if (typeof previous === "number" && page - previous > 1) {
      window.push("ellipsis");
    }
    window.push(page);
  }
  return window;
}

/**
 * Link to a catalogue page keeping the active filters/sort in the
 * query string, so paging never loses the shopper's place. Page 1
 * omits the parameter entirely, keeping the canonical first-page URL
 * clean and shareable.
 */
export function buildPageHref(
  basePath: string,
  params: Record<string, string | undefined>,
  page: number
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}
