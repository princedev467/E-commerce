import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { products, reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getProductReviews } from "@/lib/data";
import { reviewSchema, reviewSortSchema } from "@/lib/validation";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }
  const sort = reviewSortSchema.safeParse(
    new URL(request.url).searchParams.get("sort") ?? undefined
  );
  if (!sort.success) {
    return NextResponse.json({ error: "Invalid sort" }, { status: 400 });
  }
  try {
    const viewer = await getCurrentUser().catch(() => null);
    const list = await getProductReviews(productId, sort.data, viewer?.id);
    return NextResponse.json({ reviews: list, sort: sort.data });
  } catch {
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to write a review" },
      { status: 401 }
    );
  }
  if (normalizeRole(user.role) !== "buyer") {
    return NextResponse.json(
      { error: "Only buyer accounts can write reviews" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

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
    const [created] = await db
      .insert(reviews)
      .values({
        productId,
        userId: user.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();
    return NextResponse.json({ review: created }, { status: 201 });
  } catch (error) {
    console.error("POST review failed:", error);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}
