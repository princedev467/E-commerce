import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons, orderItems, orders, products, users } from "@/db/schema";
import { normalizeRole, type Role } from "@/lib/roles";
import type { OrderStatus } from "@/lib/orders";

/**
 * Admin management data (Day 9): everything the admin panel needs beyond
 * the product manager — users/sellers with per-seller revenue, recent
 * orders and coupons. All values come from the database; revenue always
 * excludes cancelled orders, matching the buyer/seller panels.
 *
 * Seller approval is a role change, not a new flag: approving a seller
 * promotes a buyer account to "seller", disabling a seller returns the
 * account to "buyer" (their products stay listed and admin-managed, but
 * the seller panel is no longer reachable). That keeps this feature free
 * of any schema change.
 */

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  /** Products this account owns as a seller. */
  productCount: number;
  productNames: string[];
  stockUnits: number;
  /** Revenue from this seller's products (excl. cancelled orders). */
  sellerRevenueInPaise: number;
  unitsSold: number;
  salesOrderCount: number;
  /** Orders this account placed as a buyer. */
  buyerOrderCount: number;
  buyerSpentInPaise: number;
}

export interface SellerRevenueRow {
  /** null = store products with no owning seller. */
  sellerId: number | null;
  sellerName: string;
  sellerEmail: string | null;
  productCount: number;
  revenueInPaise: number;
  unitsSold: number;
  orderCount: number;
}

export interface AdminOrderRow {
  id: number;
  status: OrderStatus;
  totalInPaise: number;
  discountInPaise: number;
  couponCode: string | null;
  giftWrap: boolean;
  giftMessage: string | null;
  paymentMethod: string;
  paymentStatus: string;
  buyerName: string;
  buyerEmail: string;
  shippingCity: string;
  itemCount: number;
  units: number;
  createdAt: string;
}

export interface AdminCouponRow {
  id: number;
  code: string;
  description: string;
  discountType: "percent" | "flat";
  discountValue: number;
  minOrderInPaise: number;
  maxDiscountInPaise: number | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: string | null;
}

export interface AdminManagement {
  users: AdminUserRow[];
  sellerRevenue: SellerRevenueRow[];
  /** Item revenue across every seller + store products (excl. cancelled). */
  itemRevenueInPaise: number;
  orders: AdminOrderRow[];
  ordersByStatus: Record<OrderStatus, number>;
  coupons: AdminCouponRow[];
}

const RECENT_ORDERS_LIMIT = 50;

export async function getAdminManagement(): Promise<AdminManagement> {
  const db = getDb();
  const [userRows, productRows, saleRows, orderRows, couponRows] =
    await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(users.id),
      db
        .select({
          id: products.id,
          name: products.name,
          stock: products.stock,
          sellerId: products.sellerId,
        })
        .from(products)
        .orderBy(products.id),
      db
        .select({
          orderId: orders.id,
          status: orders.status,
          sellerId: products.sellerId,
          quantity: orderItems.quantity,
          priceInPaise: orderItems.priceInPaise,
        })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .innerJoin(orders, eq(orderItems.orderId, orders.id)),
      db
        .select({
          id: orders.id,
          status: orders.status,
          totalInPaise: orders.totalInPaise,
          discountInPaise: orders.discountInPaise,
          couponCode: orders.couponCode,
          giftWrap: orders.giftWrap,
          giftMessage: orders.giftMessage,
          paymentMethod: orders.paymentMethod,
          paymentStatus: orders.paymentStatus,
          userId: orders.userId,
          shippingName: orders.shippingName,
          shippingCity: orders.shippingCity,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt)),
      db.select().from(coupons).orderBy(desc(coupons.createdAt)),
    ]);

  const userById = new Map(userRows.map((u) => [u.id, u]));

  // Per-seller aggregates keyed by seller id (null = store products).
  interface SellerAgg {
    productCount: number;
    productNames: string[];
    stockUnits: number;
    revenueInPaise: number;
    unitsSold: number;
    orderIds: Set<number>;
  }
  const emptyAgg = (): SellerAgg => ({
    productCount: 0,
    productNames: [],
    stockUnits: 0,
    revenueInPaise: 0,
    unitsSold: 0,
    orderIds: new Set(),
  });
  const sellerAgg = new Map<number | null, SellerAgg>();
  const aggFor = (sellerId: number | null) => {
    let agg = sellerAgg.get(sellerId);
    if (!agg) {
      agg = emptyAgg();
      sellerAgg.set(sellerId, agg);
    }
    return agg;
  };
  for (const product of productRows) {
    const agg = aggFor(product.sellerId);
    agg.productCount += 1;
    agg.productNames.push(product.name);
    agg.stockUnits += product.stock;
  }
  let itemRevenueInPaise = 0;
  for (const sale of saleRows) {
    if (sale.status === "cancelled") continue;
    const agg = aggFor(sale.sellerId);
    const lineTotal = sale.priceInPaise * sale.quantity;
    agg.revenueInPaise += lineTotal;
    agg.unitsSold += sale.quantity;
    agg.orderIds.add(sale.orderId);
    itemRevenueInPaise += lineTotal;
  }

  // Buyer-side aggregates + order item counts.
  const buyerAgg = new Map<number, { orderCount: number; spentInPaise: number }>();
  const ordersByStatus: Record<OrderStatus, number> = {
    pending: 0,
    paid: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const order of orderRows) {
    ordersByStatus[order.status] += 1;
    const agg = buyerAgg.get(order.userId) ?? { orderCount: 0, spentInPaise: 0 };
    agg.orderCount += 1;
    if (order.status !== "cancelled") agg.spentInPaise += order.totalInPaise;
    buyerAgg.set(order.userId, agg);
  }
  const itemsByOrder = new Map<number, { itemCount: number; units: number }>();
  for (const sale of saleRows) {
    const agg = itemsByOrder.get(sale.orderId) ?? { itemCount: 0, units: 0 };
    agg.itemCount += 1;
    agg.units += sale.quantity;
    itemsByOrder.set(sale.orderId, agg);
  }

  const adminUsers: AdminUserRow[] = userRows.map((user) => {
    const seller = sellerAgg.get(user.id) ?? emptyAgg();
    const buyer = buyerAgg.get(user.id) ?? { orderCount: 0, spentInPaise: 0 };
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
      createdAt: user.createdAt.toISOString(),
      productCount: seller.productCount,
      productNames: seller.productNames,
      stockUnits: seller.stockUnits,
      sellerRevenueInPaise: seller.revenueInPaise,
      unitsSold: seller.unitsSold,
      salesOrderCount: seller.orderIds.size,
      buyerOrderCount: buyer.orderCount,
      buyerSpentInPaise: buyer.spentInPaise,
    };
  });

  const sellerRevenue: SellerRevenueRow[] = [...sellerAgg.entries()]
    .filter(([sellerId, agg]) => sellerId !== null || agg.productCount > 0)
    .map(([sellerId, agg]) => ({
      sellerId,
      sellerName:
        sellerId === null
          ? "Store products (no seller)"
          : (userById.get(sellerId)?.name ?? `User #${sellerId}`),
      sellerEmail: sellerId === null ? null : (userById.get(sellerId)?.email ?? null),
      productCount: agg.productCount,
      revenueInPaise: agg.revenueInPaise,
      unitsSold: agg.unitsSold,
      orderCount: agg.orderIds.size,
    }))
    .sort((a, b) => b.revenueInPaise - a.revenueInPaise);

  return {
    users: adminUsers,
    sellerRevenue,
    itemRevenueInPaise,
    orders: orderRows.slice(0, RECENT_ORDERS_LIMIT).map((order) => ({
      id: order.id,
      status: order.status,
      totalInPaise: order.totalInPaise,
      discountInPaise: order.discountInPaise,
      couponCode: order.couponCode,
      giftWrap: order.giftWrap,
      giftMessage: order.giftMessage,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      buyerName: order.shippingName,
      buyerEmail: userById.get(order.userId)?.email ?? "",
      shippingCity: order.shippingCity,
      itemCount: itemsByOrder.get(order.id)?.itemCount ?? 0,
      units: itemsByOrder.get(order.id)?.units ?? 0,
      createdAt: order.createdAt.toISOString(),
    })),
    ordersByStatus,
    coupons: couponRows.map((coupon) => ({
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderInPaise: coupon.minOrderInPaise,
      maxDiscountInPaise: coupon.maxDiscountInPaise,
      maxUses: coupon.maxUses,
      usedCount: coupon.usedCount,
      active: coupon.active,
      expiresAt: coupon.expiresAt ? coupon.expiresAt.toISOString() : null,
    })),
  };
}
