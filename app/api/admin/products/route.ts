import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { productInputSchema } from "@/lib/validation";

function authErrorResponse(error: unknown) {
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (error instanceof Error && error.message === "FORBIDDEN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return null;
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    const res = authErrorResponse(error);
    if (res) return res;
    throw error;
  }
  const body = await request.json().catch(() => null);
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;
  try {
    const db = getDb();
    const [created] = await db
      .insert(products)
      .values({
        name: data.name,
        slug: `${slugify(data.name)}-${Date.now().toString(36)}`,
        description: data.description,
        priceInPaise: Math.round(data.price * 100),
        category: data.category,
        imageUrl: data.imageUrl,
        galleryImageUrls: data.galleryImageUrls,
        stock: data.stock,
        featured: data.featured,
      })
      .returning();
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("Admin create product failed:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    const res = authErrorResponse(error);
    if (res) return res;
    throw error;
  }
  const body = await request.json().catch(() => null);
  const id = Number((body as { id?: unknown })?.id);
  const parsed = productInputSchema.safeParse(body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    return NextResponse.json(
      { error: "Invalid product update", details: parsed.success ? undefined : parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;
  try {
    const db = getDb();
    const [updated] = await db
      .update(products)
      .set({
        name: data.name,
        description: data.description,
        priceInPaise: Math.round(data.price * 100),
        category: data.category,
        imageUrl: data.imageUrl,
        galleryImageUrls: data.galleryImageUrls,
        stock: data.stock,
        featured: data.featured,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Admin update product failed:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    const res = authErrorResponse(error);
    if (res) return res;
    throw error;
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }
  try {
    const db = getDb();
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning();
    if (!deleted) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete product failed:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
