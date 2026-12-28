/**
 * Related-product ranking — one place decides which products sit under
 * "Related products" on a product page and in what order, so the rail
 * is never just "the newest three in the category" again. Pure helpers
 * only; the database work (candidate + bought-together queries) lives
 * in lib/data (getRelatedProducts). Every signal comes from the
 * product rows and real orders — nothing is hardcoded per product.
 */

/** One full row at the widest grid density (5 cards per row). */
export const RELATED_PRODUCTS_LIMIT = 5;

/** The fields ranking needs; ProductWithRating satisfies this. */
export interface RelatedCandidate {
  id: number;
  name: string;
  description: string;
  category: string;
  priceInPaise: number;
  compareAtPriceInPaise: number | null;
  stock: number;
  featured: boolean;
  sellerId: number | null;
  averageRating: number;
  reviewCount: number;
}

export interface RankedRelatedProduct<T extends RelatedCandidate> {
  product: T;
  score: number;
  /** Short, honest labels for why this product is shown (max 2). */
  reasons: string[];
}

/** Words that say nothing about what a product is. */
const STOP_WORDS = new Set([
  "the", "and", "with", "for", "from", "that", "this", "your", "you",
  "are", "our", "per", "pack", "set", "pro", "series", "new",
]);

function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
  );
}

function sharedCount(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const word of a) if (b.has(word)) count += 1;
  return count;
}

/**
 * Score one candidate against the product being viewed. Same category
 * is the strongest signal, then real bought-together orders, shared
 * name/description keywords, price closeness, rating and featured.
 * Out-of-stock candidates are demoted (not hidden) so in-stock
 * alternatives come first — important when the viewed product itself
 * is sold out and the rail is the shopper's way forward.
 */
export function scoreRelatedProduct(
  source: RelatedCandidate,
  candidate: RelatedCandidate,
  boughtTogetherOrders = 0
): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  if (candidate.category === source.category) {
    score += 40;
    reasons.push(`More in ${candidate.category}`);
  }

  if (boughtTogetherOrders > 0) {
    score += Math.min(boughtTogetherOrders, 5) * 12;
    reasons.unshift("Bought with this item");
  }

  const sharedName = sharedCount(keywords(source.name), keywords(candidate.name));
  score += Math.min(sharedName, 3) * 6;
  const sharedDescription = sharedCount(
    keywords(source.description),
    keywords(candidate.description)
  );
  score += Math.min(sharedDescription, 4) * 2;

  const dearer = Math.max(source.priceInPaise, candidate.priceInPaise);
  const priceCloseness =
    dearer > 0 ? Math.min(source.priceInPaise, candidate.priceInPaise) / dearer : 0;
  score += priceCloseness * 15;
  if (priceCloseness >= 0.7) reasons.push("Similar price");

  score += candidate.averageRating * 2 + Math.min(candidate.reviewCount, 10) * 0.5;
  if (candidate.averageRating >= 4 && candidate.reviewCount > 0) {
    reasons.push("Top rated");
  }

  if (candidate.featured) score += 4;
  if (
    source.sellerId !== null &&
    candidate.sellerId !== null &&
    candidate.sellerId === source.sellerId
  ) {
    score += 5;
    reasons.push("From the same seller");
  }
  if (
    candidate.compareAtPriceInPaise !== null &&
    candidate.compareAtPriceInPaise > candidate.priceInPaise
  ) {
    score += 3;
  }

  score += candidate.stock > 0 ? 8 : -25;

  return { score, reasons: reasons.slice(0, 2) };
}

/**
 * Rank candidates for the rail: the viewed product and duplicates are
 * dropped, highest score first, rating then review count then id
 * break ties so the order is deterministic between loads.
 */
export function rankRelatedProducts<T extends RelatedCandidate>(
  source: RelatedCandidate,
  candidates: T[],
  boughtTogether: ReadonlyMap<number, number> = new Map(),
  limit: number = RELATED_PRODUCTS_LIMIT
): RankedRelatedProduct<T>[] {
  const seen = new Set<number>([source.id]);
  const ranked: RankedRelatedProduct<T>[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    const { score, reasons } = scoreRelatedProduct(
      source,
      candidate,
      boughtTogether.get(candidate.id) ?? 0
    );
    ranked.push({ product: candidate, score, reasons });
  }
  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      b.product.averageRating - a.product.averageRating ||
      b.product.reviewCount - a.product.reviewCount ||
      a.product.id - b.product.id
  );
  return ranked.slice(0, Math.max(0, limit));
}
