import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, products } from "@/db/schema";
import { slugify } from "@/lib/format";
import { productInputSchema, type ProductInput } from "@/lib/validation";

/**
 * Shared product create / update / delete logic for the admin and seller
 * panels, so both use exactly one implementation.
 *
 * Scope decides what the caller may touch:
 * - admin: `sellerId: null` — any product, may set `featured`.
 * - seller: `sellerId: <own id>` — new products are owned by the seller,
 *   updates/deletes only match products they own, and `featured` (a
 *   storefront promotion) can never be set by a seller.
 */
export interface ProductScope {
  sellerId: number | null;
  allowFeatured: boolean;
}

function productValues(data: ProductInput) {
  return {
    name: data.name,
    description: data.description,
    priceInPaise: Math.round(data.price * 100),
    compareAtPriceInPaise:
      data.compareAtPrice === null
        ? null
        : Math.round(data.compareAtPrice * 100),
    category: data.category,
    imageUrl: data.imageUrl,
    galleryImageUrls: data.galleryImageUrls,
    colourVariants: data.colourVariants,
    stock: data.stock,
  };
}

/** Ownership condition for seller scope; undefined (no filter) for admin. */
function ownedBy(scope: ProductScope) {
  return scope.sellerId === null
    ? undefined
    : eq(products.sellerId, scope.sellerId);
}

function parseProductBody(body: unknown) {
  const parsed = productInputSchema.safeParse(body);
  if (parsed.success) return { data: parsed.data, error: null };
  return {
    data: null,
    error: NextResponse.json(
      { error: "Invalid product details", details: parsed.error.flatten() },
      { status: 400 }
    ),
  };
}

/** POST handler body: create a product in the caller's scope. */
export async function createProductResponse(
  request: Request,
  scope: ProductScope
) {
  const body = await request.json().catch(() => null);
  const { data, error } = parseProductBody(body);
  if (error || !data) return error;
  try {
    const db = getDb();
    const [created] = await db
      .insert(products)
      .values({
        ...productValues(data),
        slug: `${slugify(data.name)}-${Date.now().toString(36)}`,
        sellerId: scope.sellerId,
        featured: scope.allowFeatured ? data.featured : false,
      })
      .returning();
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("Create product failed:", err);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}

/** PUT handler body: update a product the caller is allowed to manage. */
export async function updateProductResponse(
  request: Request,
  scope: ProductScope
) {
  const body = await request.json().catch(() => null);
  const id = Number((body as { id?: unknown })?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }
  const { data, error } = parseProductBody(body);
  if (error || !data) return error;
  try {
    const db = getDb();
    const [updated] = await db
      .update(products)
      .set({
        ...productValues(data),
        // Sellers never change the featured flag; admin updates apply it.
        ...(scope.allowFeatured ? { featured: data.featured } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(products.id, id), ownedBy(scope)))
      .returning();
    if (!updated) {
      return NextResponse.json(
        {
          error:
            scope.sellerId === null
              ? "Product not found"
              : "Product not found in your seller account",
        },
        { status: 404 }
      );
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("Update product failed:", err);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

/**
 * DELETE handler body: delete a product in scope. A product that appears
 * in past orders cannot be deleted (order history must stay intact), so
 * that case returns a clear 409 instead of a database error.
 */
export async function deleteProductResponse(
  request: Request,
  scope: ProductScope
) {
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }
  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, id), ownedBy(scope)))
      .limit(1);
    if (!existing) {
      return NextResponse.json(
        {
          error:
            scope.sellerId === null
              ? "Product not found"
              : "Product not found in your seller account",
        },
        { status: 404 }
      );
    }
    const [ordered] = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.productId, id))
      .limit(1);
    if (ordered) {
      return NextResponse.json(
        {
          error:
            "This product appears in past orders, so it cannot be deleted. Set its stock to 0 to stop selling it.",
        },
        { status: 409 }
      );
    }
    await db
      .delete(products)
      .where(and(eq(products.id, id), ownedBy(scope)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete product failed:", err);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
