import { NextResponse, type NextRequest } from "next/server";
import { getProducts } from "@/lib/data";
import { productQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = productQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  try {
    const products = await getProducts(parsed.data);
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/products failed:", error);
    return NextResponse.json(
      { error: "Failed to load products. Is DATABASE_URL configured?" },
      { status: 500 }
    );
  }
}
