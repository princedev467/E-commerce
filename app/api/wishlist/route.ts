import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products, wishlists } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getWishlist, isWishlisted } from "@/lib/data";
import { wishlistSchema } from "@/lib/validation";

function parseProductId(value: string | null): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * GET /api/wishlist — the signed-in user's saved products.
 * GET /api/wishlist?productId=<id> — whether that product is wishlisted.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view your wishlist" }, { status: 401 });
  }

  const productId = parseProductId(new URL(request.url).searchParams.get("productId"));

  try {
    if (productId !== null) {
      return NextResponse.json({ wishlisted: await isWishlisted(user.id, productId) });
    }
    const items = await getWishlist(user.id);
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "Failed to load wishlist" }, { status: 500 });
  }
}

/** POST /api/wishlist — save a product to the wishlist. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save products" }, { status: 401 });
  }
  if (normalizeRole(user.role) !== "buyer") {
    return NextResponse.json({ error: "Only buyer accounts have a wishlist" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = wishlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { productId } = parsed.data;

  try {
    const db = getDb();
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (await isWishlisted(user.id, productId)) {
      return NextResponse.json(
        { error: "Product is already in your wishlist" },
        { status: 409 }
      );
    }
    const [created] = await db
      .insert(wishlists)
      .values({ userId: user.id, productId })
      .returning();
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST wishlist failed:", error);
    return NextResponse.json({ error: "Failed to save product" }, { status: 500 });
  }
}

/** DELETE /api/wishlist?productId=<id> — remove a product from the wishlist. */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to update your wishlist" }, { status: 401 });
  }

  const productId = parseProductId(new URL(request.url).searchParams.get("productId"));
  if (productId === null) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(wishlists)
      .where(
        and(eq(wishlists.userId, user.id), eq(wishlists.productId, productId))
      )
      .returning();
    if (!deleted) {
      return NextResponse.json({ error: "Product is not in your wishlist" }, { status: 404 });
    }
    return NextResponse.json({ removed: true });
  } catch (error) {
    console.error("DELETE wishlist failed:", error);
    return NextResponse.json({ error: "Failed to remove product" }, { status: 500 });
  }
}
