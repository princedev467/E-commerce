import { LOW_STOCK_THRESHOLD, stockState } from "@/lib/stock";

/**
 * Inventory / low-stock alerts for the admin panel (Day 20).
 *
 * Pure helpers, shared by the server query and the admin UI, so the
 * severity, days-of-cover and restock suggestion are computed one way
 * everywhere. Everything is derived from live database values (current
 * stock, selling price, units sold in the sales window) — the only
 * fixed numbers are the shared low-stock threshold from lib/stock and
 * the cover target below.
 */

/** Sales window used to estimate how fast a product is selling. */
export const SALES_WINDOW_DAYS = 30;

/** A restock suggestion aims to cover roughly this many days of sales. */
export const RESTOCK_COVER_DAYS = 30;

/** At or below this many days of cover, a low product is urgent. */
export const URGENT_COVER_DAYS = 7;

export type InventorySeverity = "critical" | "urgent" | "warning" | "healthy";

export interface InventoryInput {
  id: number;
  name: string;
  category: string;
  imageUrl: string;
  priceInPaise: number;
  stock: number;
  sellerId: number | null;
  sellerName: string | null;
  sellerEmail: string | null;
  /** Units sold in the last SALES_WINDOW_DAYS days (excl. cancelled). */
  unitsSoldInWindow: number;
}

export interface InventoryRow extends InventoryInput {
  severity: InventorySeverity;
  /** Stock valued at the current selling price. */
  stockValueInPaise: number;
  /**
   * Estimated days until stock runs out at the recent sales rate.
   * null when nothing sold in the window (no rate to estimate from).
   */
  daysOfCover: number | null;
  /** Units to add to reach the cover target; 0 for healthy products. */
  suggestedRestock: number;
}

export interface InventoryReport {
  /** Every product, most urgent first. */
  rows: InventoryRow[];
  /** Only the products that need attention, most urgent first. */
  alerts: InventoryRow[];
  totalProducts: number;
  totalUnits: number;
  /** Whole catalogue valued at selling prices. */
  inventoryValueInPaise: number;
  outOfStockCount: number;
  lowStockCount: number;
  healthyCount: number;
  /** Selling-price value of the units a suggested restock would add. */
  suggestedRestockValueInPaise: number;
}

const SEVERITY_RANK: Record<InventorySeverity, number> = {
  critical: 0,
  urgent: 1,
  warning: 2,
  healthy: 3,
};

export const SEVERITY_LABELS: Record<InventorySeverity, string> = {
  critical: "Out of stock",
  urgent: "Urgent — selling fast",
  warning: "Low stock",
  healthy: "Healthy",
};

function severityFor(stock: number, daysOfCover: number | null): InventorySeverity {
  const state = stockState(stock);
  if (state === "out-of-stock") return "critical";
  if (state === "in-stock") return "healthy";
  return daysOfCover !== null && daysOfCover <= URGENT_COVER_DAYS
    ? "urgent"
    : "warning";
}

export function inventoryRow(input: InventoryInput): InventoryRow {
  const dailySales = input.unitsSoldInWindow / SALES_WINDOW_DAYS;
  const daysOfCover =
    dailySales > 0 ? Math.floor(input.stock / dailySales) : null;
  const severity = severityFor(input.stock, daysOfCover);

  // Restock target: enough for the cover period at the recent sales
  // rate, but never less than twice the low-stock threshold, so a
  // slow seller still gets a sensible minimum suggestion.
  const target = Math.max(
    LOW_STOCK_THRESHOLD * 2,
    Math.ceil(dailySales * RESTOCK_COVER_DAYS)
  );
  const suggestedRestock =
    severity === "healthy" ? 0 : Math.max(0, target - input.stock);

  return {
    ...input,
    severity,
    stockValueInPaise: input.priceInPaise * input.stock,
    daysOfCover,
    suggestedRestock,
  };
}

/** Most urgent first; within a severity, least cover / stock first. */
export function compareInventoryRows(a: InventoryRow, b: InventoryRow): number {
  const bySeverity = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  if (bySeverity !== 0) return bySeverity;
  const coverA = a.daysOfCover ?? Number.POSITIVE_INFINITY;
  const coverB = b.daysOfCover ?? Number.POSITIVE_INFINITY;
  if (coverA !== coverB) return coverA - coverB;
  if (a.stock !== b.stock) return a.stock - b.stock;
  return a.name.localeCompare(b.name);
}

export function buildInventoryReport(inputs: InventoryInput[]): InventoryReport {
  const rows = inputs.map(inventoryRow).sort(compareInventoryRows);
  const alerts = rows.filter((row) => row.severity !== "healthy");
  return {
    rows,
    alerts,
    totalProducts: rows.length,
    totalUnits: rows.reduce((sum, row) => sum + row.stock, 0),
    inventoryValueInPaise: rows.reduce(
      (sum, row) => sum + row.stockValueInPaise,
      0
    ),
    outOfStockCount: rows.filter((row) => row.severity === "critical").length,
    lowStockCount: rows.filter(
      (row) => row.severity === "urgent" || row.severity === "warning"
    ).length,
    healthyCount: rows.filter((row) => row.severity === "healthy").length,
    suggestedRestockValueInPaise: alerts.reduce(
      (sum, row) => sum + row.suggestedRestock * row.priceInPaise,
      0
    ),
  };
}

/** Human days-of-cover line for the admin table. */
export function daysOfCoverLabel(row: InventoryRow): string {
  if (row.stock <= 0) return "—";
  if (row.daysOfCover === null) return `No sales in ${SALES_WINDOW_DAYS} days`;
  if (row.daysOfCover === 0) return "Under a day";
  return row.daysOfCover === 1 ? "About 1 day" : `About ${row.daysOfCover} days`;
}
