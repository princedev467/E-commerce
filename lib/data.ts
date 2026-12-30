import { cache } from "react";
import { and, asc, avg, count, desc, eq, gte, ilike, inArray, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import {
  products,
  reviews,
  orders,
  orderItems,
  wishlists,
  users,
  coupons,
  reviewHelpfulVotes,
  type Product,
} from "@/db/schema";
import type { ReviewSort } from "@/lib/validation";
import { LOW_STOCK_THRESHOLD } from "@/lib/stock";
import {
  CATALOGUE_PAGE_SIZE,
  clampPage,
  totalPagesFor,
} from "@/lib/pagination";
import {
  RELATED_PRODUCTS_LIMIT,
  rankRelatedProducts,
  type RankedRelatedProduct,
} from "@/lib/related-products";

export interface ProductWithRating extends Product {
  averageRating: number;
  reviewCount: number;
}

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number; // rupees
  maxPrice?: number; // rupees
  sort?: "relevance" | "newest" | "price-asc" | "price-desc" | "rating" | "name";
  featuredOnly?: boolean;
  /** Hide out-of-stock products (stock = 0). */
  inStockOnly?: boolean;
}

async function withRatings(rows: Product[]): Promise<ProductWithRating[]> {
  const db = getDb();
  if (rows.length === 0) return [];
  const stats = await db
    .select({
      productId: reviews.productId,
      average: avg(reviews.rating),
      total: count(reviews.id),
    })
    .from(reviews)
    // Only the products on screen, not every review in the store.
    .where(inArray(reviews.productId, rows.map((p) => p.id)))
    .groupBy(reviews.productId);
  const map = new Map(stats.map((s) => [s.productId, s]));
  return rows.map((p) => ({
    ...p,
    averageRating: map.get(p.id)?.average
      ? Math.round(Number(map.get(p.id)!.average) * 10) / 10
      : 0,
    reviewCount: map.get(p.id)?.total ?? 0,
  }));
}

/**
 * Relevance for search results: exact/prefix name matches first, then
 * name, category and description matches, with a small featured boost.
 * Rating breaks ties in getProducts. Nothing here is hardcoded data —
 * every score comes from the product row itself.
 */
function relevanceScore(product: Product, term: string): number {
  const query = term.toLowerCase();
  const name = product.name.toLowerCase();
  let score = 0;
  if (name === query) score += 100;
  else if (name.startsWith(query)) score += 60;
  else if (name.includes(query)) score += 40;
  if (product.category.toLowerCase().includes(query)) score += 20;
  if (product.description.toLowerCase().includes(query)) score += 10;
  if (product.featured) score += 5;
  return score;
}

/** WHERE conditions for a catalogue filter set — shared by every
 * product-list query so filters can never drift between pages. */
function productConditions(filters: ProductFilters) {
  const conditions = [];
  const searchTerm = filters.search?.trim();
  if (searchTerm) {
    // Escape LIKE wildcards so a typed % or _ matches literally.
    const pattern = `%${searchTerm.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      sql`(${ilike(products.name, pattern)} OR ${ilike(
        products.category,
        pattern
      )} OR ${ilike(products.description, pattern)})`
    );
  }
  if (filters.category) conditions.push(eq(products.category, filters.category));
  if (filters.minPrice !== undefined)
    conditions.push(gte(products.priceInPaise, Math.round(filters.minPrice * 100)));
  if (filters.maxPrice !== undefined)
    conditions.push(lte(products.priceInPaise, Math.round(filters.maxPrice * 100)));
  if (filters.featuredOnly) conditions.push(eq(products.featured, true));
  if (filters.inStockOnly) conditions.push(gte(products.stock, 1));
  return conditions;
}

/**
 * Database ordering for the sorts PostgreSQL can do directly. The id
 * tie-breaker keeps the order fully deterministic when prices, names
 * or creation times tie, so a product can never appear on two
 * catalogue pages (or none) while paging.
 */
function productOrderBy(sort: ProductFilters["sort"]) {
  return sort === "price-asc"
    ? [asc(products.priceInPaise), asc(products.id)]
    : sort === "price-desc"
      ? [desc(products.priceInPaise), desc(products.id)]
      : sort === "name"
        ? [asc(products.name), asc(products.id)]
        : [desc(products.createdAt), desc(products.id)];
}

/** Rating/relevance ordering, computed from the rated rows. */
function sortRatedProducts(
  rated: ProductWithRating[],
  filters: ProductFilters
): ProductWithRating[] {
  const searchTerm = filters.search?.trim();
  if (filters.sort === "rating") {
    rated.sort(
      (a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount
    );
  } else if (filters.sort === "relevance" && searchTerm) {
    rated.sort(
      (a, b) =>
        relevanceScore(b, searchTerm) - relevanceScore(a, searchTerm) ||
        b.averageRating - a.averageRating ||
        b.reviewCount - a.reviewCount
    );
  }
  return rated;
}

export async function getProducts(
  filters: ProductFilters = {}
): Promise<ProductWithRating[]> {
  const db = getDb();
  const conditions = productConditions(filters);
  const rows = await db
    .select()
    .from(products)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(...productOrderBy(filters.sort));

  return sortRatedProducts(await withRatings(rows), filters);
}

export interface ProductsPage {
  products: ProductWithRating[];
  /** Products matching the filters across every page. */
  total: number;
  /** The page actually served (requested page clamped into range). */
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * One page of the catalogue for All Products, Search and the products
 * API. Sorts PostgreSQL can order (newest, price, name) are paged in
 * the database with LIMIT/OFFSET and only that page's ratings are
 * loaded. Rating/relevance order is computed from the rated rows
 * (as before), then sliced — the page a shopper sees is identical
 * either way. A requested page past the end serves the last page
 * instead of an empty grid.
 */
export async function getProductsPage(
  filters: ProductFilters = {},
  requestedPage = 1,
  pageSize: number = CATALOGUE_PAGE_SIZE
): Promise<ProductsPage> {
  const safePageSize = Math.max(1, Math.floor(pageSize) || CATALOGUE_PAGE_SIZE);
  const searchTerm = filters.search?.trim();
  const computedSort =
    filters.sort === "rating" ||
    (filters.sort === "relevance" && Boolean(searchTerm));

  if (computedSort) {
    const all = await getProducts(filters);
    const totalPages = totalPagesFor(all.length, safePageSize);
    const page = clampPage(requestedPage, totalPages);
    return {
      products: all.slice((page - 1) * safePageSize, page * safePageSize),
      total: all.length,
      page,
      pageSize: safePageSize,
      totalPages,
    };
  }

  const db = getDb();
  const conditions = productConditions(filters);
  const where = conditions.length ? and(...conditions) : undefined;
  const [countRow] = await db
    .select({ total: count(products.id) })
    .from(products)
    .where(where);
  const total = countRow?.total ?? 0;
  const totalPages = totalPagesFor(total, safePageSize);
  const page = clampPage(requestedPage, totalPages);
  const rows = await db
    .select()
    .from(products)
    .where(where)
    .orderBy(...productOrderBy(filters.sort))
    .limit(safePageSize)
    .offset((page - 1) * safePageSize);
  return {
    products: await withRatings(rows),
    total,
    page,
    pageSize: safePageSize,
    totalPages,
  };
}

/**
 * Categories present in a filtered result set, with product counts,
 * most first — counted across every page, not just the one on
 * screen, so the search page's "In these results" chips stay honest
 * once results are paginated.
 */
export async function getProductCategoryCounts(
  filters: ProductFilters = {}
): Promise<{ category: string; count: number }[]> {
  const db = getDb();
  const conditions = productConditions(filters);
  const total = count(products.id);
  const rows = await db
    .select({ category: products.category, count: total })
    .from(products)
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(products.category)
    .orderBy(desc(total), asc(products.category));
  return rows;
}

/**
 * One product with its rating. Wrapped in React cache() so the
 * product page and its generateMetadata share a single query per
 * request instead of reading the same row twice.
 */
export const getProductById = cache(async function getProductById(
  id: number
): Promise<ProductWithRating | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!row) return null;
  const [rated] = await withRatings([row]);
  return rated;
});

/**
 * Products for the comparison page, in the order the shopper picked
 * them (the ?ids= order). Ids that no longer exist are simply left
 * out. One query plus the shared ratings query — no per-product N+1.
 */
export async function getProductsByIds(
  ids: number[]
): Promise<ProductWithRating[]> {
  if (ids.length === 0) return [];
  const db = getDb();
  const rows = await db
    .select()
    .from(products)
    .where(inArray(products.id, ids));
  const rated = await withRatings(rows);
  const byId = new Map(rated.map((p) => [p.id, p]));
  return ids
    .map((id) => byId.get(id))
    .filter((p): p is ProductWithRating => p !== undefined);
}

export type RelatedProduct = RankedRelatedProduct<ProductWithRating>;

/**
 * Ranked related products for a product page (lib/related-products
 * scores them). Candidates come from three bounded queries run in
 * parallel — same category, featured products (so the rail still
 * fills when a category has few products) and products bought in the
 * same non-cancelled orders as this one — then one shared ratings
 * query. No query loads the whole catalogue.
 */
export async function getRelatedProducts(
  product: ProductWithRating,
  limit: number = RELATED_PRODUCTS_LIMIT
): Promise<RelatedProduct[]> {
  const db = getDb();
  const boughtWith = alias(orderItems, "bought_with_items");
  const boughtTogetherOrders = sql<number>`count(distinct ${boughtWith.orderId})`;
  const [sameCategory, featured, boughtTogether] = await Promise.all([
    db
      .select()
      .from(products)
      .where(
        and(eq(products.category, product.category), ne(products.id, product.id))
      )
      .orderBy(desc(products.featured), desc(products.createdAt), desc(products.id))
      .limit(24),
    db
      .select()
      .from(products)
      .where(and(eq(products.featured, true), ne(products.id, product.id)))
      .orderBy(desc(products.createdAt), desc(products.id))
      .limit(12),
    db
      .select({
        productId: boughtWith.productId,
        orders: boughtTogetherOrders,
      })
      .from(orderItems)
      .innerJoin(
        boughtWith,
        and(
          eq(boughtWith.orderId, orderItems.orderId),
          ne(boughtWith.productId, product.id)
        )
      )
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(
        and(eq(orderItems.productId, product.id), ne(orders.status, "cancelled"))
      )
      .groupBy(boughtWith.productId)
      .orderBy(desc(boughtTogetherOrders))
      .limit(12),
  ]);

  const boughtTogetherCounts = new Map(
    boughtTogether.map((row) => [row.productId, Number(row.orders)])
  );
  const candidates = new Map<number, Product>();
  for (const row of [...sameCategory, ...featured]) {
    if (!candidates.has(row.id)) candidates.set(row.id, row);
  }
  const missingBoughtTogether = [...boughtTogetherCounts.keys()].filter(
    (id) => !candidates.has(id)
  );
  if (missingBoughtTogether.length > 0) {
    const rows = await db
      .select()
      .from(products)
      .where(inArray(products.id, missingBoughtTogether));
    for (const row of rows) candidates.set(row.id, row);
  }

  const rated = await withRatings([...candidates.values()]);
  return rankRelatedProducts(product, rated, boughtTogetherCounts, limit);
}

/**
 * Live stock for a set of product ids in one query — the cart and
 * checkout check this before order placement. Ids that no longer
 * exist are absent from the returned map.
 */
export async function getProductStock(
  ids: number[]
): Promise<Record<number, number>> {
  if (ids.length === 0) return {};
  const db = getDb();
  const rows = await db
    .select({ id: products.id, stock: products.stock })
    .from(products)
    .where(inArray(products.id, ids));
  return Object.fromEntries(rows.map((row) => [row.id, row.stock]));
}

/**
 * Reviews for one product with their helpful-vote counts, in the
 * order the shopper picked (most helpful by default, newest breaks
 * ties). When a viewer is signed in, each row also says whether they
 * already voted and whether the review is their own, so the page can
 * show the right button state without a second query.
 */
export async function getProductReviews(
  productId: number,
  sort: ReviewSort = "helpful",
  viewerId?: number
) {
  const db = getDb();
  const helpfulCount = count(reviewHelpfulVotes.id);
  const orderBy = {
    helpful: [desc(helpfulCount), desc(reviews.createdAt)],
    newest: [desc(reviews.createdAt)],
    oldest: [asc(reviews.createdAt)],
    highest: [desc(reviews.rating), desc(helpfulCount), desc(reviews.createdAt)],
    lowest: [asc(reviews.rating), desc(helpfulCount), desc(reviews.createdAt)],
  }[sort];
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      userName: users.name,
      helpfulCount,
      votedByViewer: sql<boolean>`coalesce(bool_or(${reviewHelpfulVotes.userId} = ${viewerId ?? -1}), false)`,
      isOwn: sql<boolean>`${reviews.userId} = ${viewerId ?? -1}`,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .leftJoin(
      reviewHelpfulVotes,
      eq(reviewHelpfulVotes.reviewId, reviews.id)
    )
    .where(eq(reviews.productId, productId))
    .groupBy(reviews.id, users.name)
    .orderBy(...orderBy);
}

export async function getUserOrders(userId: number) {
  const db = getDb();
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));
  if (userOrders.length === 0) return [];
  // One query for every order's items instead of one query per order.
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, userOrders.map((o) => o.id)));
  const itemsByOrder = new Map<number, typeof items>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }
  return userOrders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

/**
 * One order with its items (incl. current product image) for the tracking
 * page. Returns null when the order does not exist or belongs to another
 * customer, so order ids cannot be used to view someone else's order;
 * admins may view any order.
 */
export async function getOrderForTracking(
  orderId: number,
  userId: number,
  isAdmin: boolean
) {
  const db = getDb();
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order || (!isAdmin && order.userId !== userId)) return null;
  const items = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      priceInPaise: orderItems.priceInPaise,
      imageUrl: products.imageUrl,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function getWishlist(userId: number): Promise<ProductWithRating[]> {
  const db = getDb();
  const rows = await db
    .select({ product: products })
    .from(wishlists)
    .innerJoin(products, eq(wishlists.productId, products.id))
    .where(eq(wishlists.userId, userId))
    .orderBy(desc(wishlists.createdAt));
  return withRatings(rows.map((r) => r.product));
}

export async function isWishlisted(
  userId: number,
  productId: number
): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(
      and(eq(wishlists.userId, userId), eq(wishlists.productId, productId))
    )
    .limit(1);
  return Boolean(row);
}

export async function getCategories(): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .selectDistinct({ category: products.category })
    .from(products)
    .orderBy(asc(products.category));
  return rows.map((r) => r.category);
}

/** Buyer panel: purchase orders plus wishlist size, all from the database. */
export async function getBuyerOverview(userId: number) {
  const db = getDb();
  const [ordersList, wishlistRows] = await Promise.all([
    getUserOrders(userId),
    db
      .select({ total: count(wishlists.id) })
      .from(wishlists)
      .where(eq(wishlists.userId, userId)),
  ]);
  const spentInPaise = ordersList
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalInPaise, 0);
  return {
    orders: ordersList,
    orderCount: ordersList.length,
    spentInPaise,
    wishlistCount: wishlistRows[0]?.total ?? 0,
  };
}

/**
 * Seller panel: the seller's own products and the sales of those products.
 * Revenue/units exclude cancelled orders; one joined query, aggregated here.
 */
export async function getSellerDashboard(sellerId: number) {
  const db = getDb();
  const [ownProducts, sales] = await Promise.all([
    db
      .select()
      .from(products)
      .where(eq(products.sellerId, sellerId))
      .orderBy(desc(products.createdAt)),
    db
      .select({
        orderId: orders.id,
        status: orders.status,
        createdAt: orders.createdAt,
        buyerName: orders.shippingName,
        productName: orderItems.productName,
        quantity: orderItems.quantity,
        priceInPaise: orderItems.priceInPaise,
      })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(eq(products.sellerId, sellerId))
      .orderBy(desc(orders.createdAt)),
  ]);
  const liveSales = sales.filter((s) => s.status !== "cancelled");
  return {
    products: ownProducts,
    sales,
    revenueInPaise: liveSales.reduce((sum, s) => sum + s.priceInPaise * s.quantity, 0),
    unitsSold: liveSales.reduce((sum, s) => sum + s.quantity, 0),
    salesOrderCount: new Set(liveSales.map((s) => s.orderId)).size,
    stockUnits: ownProducts.reduce((sum, p) => sum + p.stock, 0),
    lowStockCount: ownProducts.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).length,
  };
}

/** Admin panel overview: store-wide counts by role, catalogue and revenue. */
export async function getAdminOverview() {
  const db = getDb();
  const [userRows, productRows, orderRows, couponRows] = await Promise.all([
    db.select({ role: users.role, total: count(users.id) }).from(users).groupBy(users.role),
    db.select({ total: count(products.id) }).from(products),
    db
      .select({
        total: count(orders.id),
        revenue: sql<number>`coalesce(sum(case when ${orders.status} <> 'cancelled' then ${orders.totalInPaise} else 0 end), 0)`,
      })
      .from(orders),
    db.select({ total: count(coupons.id) }).from(coupons),
  ]);
  const byRole = { buyer: 0, seller: 0, admin: 0 };
  for (const row of userRows) {
    if (row.role === "seller") byRole.seller += row.total;
    else if (row.role === "admin") byRole.admin += row.total;
    else byRole.buyer += row.total;
  }
  return {
    usersByRole: byRole,
    productCount: productRows[0]?.total ?? 0,
    orderCount: orderRows[0]?.total ?? 0,
    revenueInPaise: Number(orderRows[0]?.revenue ?? 0),
    couponCount: couponRows[0]?.total ?? 0,
  };
}
