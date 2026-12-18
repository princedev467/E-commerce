import { NextResponse } from "next/server";
import { getProductById, getProductReviews } from "@/lib/data";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product id" }, { status: 400 });
  }
  try {
    const [product, reviews] = await Promise.all([
      getProductById(productId),
      getProductReviews(productId),
    ]);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product, reviews });
  } catch (error) {
    console.error("GET /api/products/[id] failed:", error);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}
