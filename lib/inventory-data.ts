import { and, eq, gte, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, products, users } from "@/db/schema";
import {
  buildInventoryReport,
  SALES_WINDOW_DAYS,
  type InventoryReport,
} from "@/lib/inventory";

/**
 * Server query behind the admin inventory alerts: every product with its
 * owning seller, plus units sold in the recent sales window (cancelled
 * orders excluded, matching every other revenue/sales figure). Two
 * queries total, however large the catalogue is.
 */
export async function getInventoryReport(): Promise<InventoryReport> {
  const db = getDb();
  const windowStart = new Date(
    Date.now() - SALES_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const [productRows, salesRows] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        category: products.category,
        imageUrl: products.imageUrl,
        priceInPaise: products.priceInPaise,
        stock: products.stock,
        sellerId: products.sellerId,
        sellerName: users.name,
        sellerEmail: users.email,
      })
      .from(products)
      .leftJoin(users, eq(products.sellerId, users.id)),
    db
      .select({
        productId: orderItems.productId,
        units: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(ne(orders.status, "cancelled"), gte(orders.createdAt, windowStart))
      )
      .groupBy(orderItems.productId),
  ]);

  const soldByProduct = new Map(
    salesRows.map((row) => [row.productId, Number(row.units)])
  );

  return buildInventoryReport(
    productRows.map((row) => ({
      ...row,
      unitsSoldInWindow: soldByProduct.get(row.id) ?? 0,
    }))
  );
}
