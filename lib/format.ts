export function formatINR(priceInPaise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(priceInPaise / 100);
}

/**
 * Whole-percent discount of `priceInPaise` against an optional
 * compare-at (MRP) price, or null when there is no genuine discount
 * to show. Single source for the card and product-page badges.
 */
export function discountPercent(
  priceInPaise: number,
  compareAtPriceInPaise: number | null | undefined
): number | null {
  if (!compareAtPriceInPaise || compareAtPriceInPaise <= priceInPaise) {
    return null;
  }
  const percent = Math.round(
    ((compareAtPriceInPaise - priceInPaise) / compareAtPriceInPaise) * 100
  );
  return percent > 0 ? percent : null;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}
