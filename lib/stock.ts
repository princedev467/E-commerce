/**
 * Shared stock rules — one place decides what "low stock" and
 * "out of stock" mean, so cards, product pages, the cart, checkout
 * and the seller/admin panels never drift apart.
 */

/** Stock at or below this (but above zero) is shown as low stock. */
export const LOW_STOCK_THRESHOLD = 5;

export type StockState = "out-of-stock" | "low-stock" | "in-stock";

export function stockState(stock: number): StockState {
  if (stock <= 0) return "out-of-stock";
  if (stock <= LOW_STOCK_THRESHOLD) return "low-stock";
  return "in-stock";
}

/** Shopper-facing stock line, e.g. "Only 3 left — order soon". */
export function stockLabel(stock: number): string {
  switch (stockState(stock)) {
    case "out-of-stock":
      return "Out of stock";
    case "low-stock":
      return `Only ${stock} left — order soon`;
    default:
      return `In stock (${stock} available)`;
  }
}

export interface CartStockIssue {
  productId: number;
  name: string;
  /** Units the shopper wants. */
  quantity: number;
  /** Units actually available now (0 when out of stock / removed). */
  available: number;
}

/**
 * Compare cart quantities with live stock. `liveStock` maps product id
 * to current stock; a product missing from the map no longer exists,
 * so it counts as 0 available. Returns only the lines that cannot be
 * fulfilled as-is.
 */
export function cartStockIssues(
  items: { productId: number; name: string; quantity: number }[],
  liveStock: Record<number, number>
): CartStockIssue[] {
  return items
    .map((item) => ({
      productId: item.productId,
      name: item.name,
      quantity: item.quantity,
      available: liveStock[item.productId] ?? 0,
    }))
    .filter((issue) => issue.quantity > issue.available);
}

/** Human line for one issue, shared by the cart and checkout banners. */
export function cartStockIssueLabel(issue: CartStockIssue): string {
  return issue.available === 0
    ? `“${issue.name}” is out of stock now — remove it to continue.`
    : `Only ${issue.available} of “${issue.name}” left (you have ${issue.quantity} in your cart).`;
}
