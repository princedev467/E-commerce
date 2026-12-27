import { NextResponse, type NextRequest } from "next/server";
import { getProducts, getProductsPage } from "@/lib/data";
import { productQuerySchema } from "@/lib/validation";

/**
 * GET /api/products — catalogue list with search/category/price/sort.
 * Add ?page= (and optionally ?pageSize=, max 60) for one page of
 * results plus pagination totals; without them the full matching
 * list is returned, as before.
 */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = productQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { page, pageSize, ...filters } = parsed.data;
  try {
    if (page !== undefined || pageSize !== undefined) {
      const result = await getProductsPage(filters, page ?? 1, pageSize);
      return NextResponse.json({
        products: result.products,
        pagination: {
          page: result.page,
          pageSize: result.pageSize,
          total: result.total,
          totalPages: result.totalPages,
          hasNextPage: result.page < result.totalPages,
          hasPreviousPage: result.page > 1,
        },
      });
    }
    const products = await getProducts(filters);
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/products failed:", error);
    return NextResponse.json(
      { error: "Failed to load products. Is DATABASE_URL configured?" },
      { status: 500 }
    );
  }
}
