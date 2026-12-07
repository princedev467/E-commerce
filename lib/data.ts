import { and, asc, avg, count, desc, eq, gte, ilike, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  products,
  reviews,
  orders,
  orderItems,
  wishlists,
  type Product,
} from "@/db/schema";

export interface ProductWithRating extends Product {
  averageRating: number;
  reviewCount: number;
}

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number; // rupees
  maxPrice?: number; // rupees
  sort?: "newest" | "price-asc" | "price-desc" | "rating" | "name";
  featuredOnly?: boolean;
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

export async function getProducts(
  filters: ProductFilters = {}
): Promise<ProductWithRating[]> {
  const db = getDb();
  const conditions = [];
  if (filters.search) {
    conditions.push(
      sql`(${ilike(products.name, `%${filters.search}%`)} OR ${ilike(
        products.description,
        `%${filters.search}%`
      )})`
    );
  }
  if (filters.category) conditions.push(eq(products.category, filters.category));
  if (filters.minPrice !== undefined)
    conditions.push(gte(products.priceInPaise, Math.round(filters.minPrice * 100)));
  if (filters.maxPrice !== undefined)
    conditions.push(lte(products.priceInPaise, Math.round(filters.maxPrice * 100)));
  if (filters.featuredOnly) conditions.push(eq(products.featured, true));

  const orderBy =
    filters.sort === "price-asc"
      ? asc(products.priceInPaise)
      : filters.sort === "price-desc"
        ? desc(products.priceInPaise)
        : filters.sort === "name"
          ? asc(products.name)
          : desc(products.createdAt);

  const rows = await db
    .select()
    .from(products)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(orderBy);

  const rated = await withRatings(rows);
  if (filters.sort === "rating") {
    rated.sort((a, b) => b.averageRating - a.averageRating);
  }
  return rated;
}

export async function getProductById(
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
}

export async function getProductReviews(productId: number) {
  const db = getDb();
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      userName: sql<string>`(select name from users where users.id = ${reviews.userId})`,
    })
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));
}

export async function getUserOrders(userId: number) {
  const db = getDb();
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));
  const result = [];
  for (const order of userOrders) {
    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    result.push({ ...order, items });
  }
  return result;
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
