import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getProducts } from "@/lib/data";

const querySchema = z.object({
  q: z.string().trim().min(1).max(100),
});

const MAX_SUGGESTIONS = 8;
const MAX_CATEGORIES = 3;

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    q: request.nextUrl.searchParams.get("q") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ suggestions: [], categories: [], total: 0 });
  }

  try {
    const products = await getProducts({ search: parsed.data.q, sort: "relevance" });
    const top = products.slice(0, MAX_SUGGESTIONS);
    const categories = [...new Set(products.map((p) => p.category))].slice(
      0,
      MAX_CATEGORIES
    );
    return NextResponse.json({
      suggestions: top.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        priceInPaise: p.priceInPaise,
        imageUrl: p.imageUrl,
        averageRating: p.averageRating,
        reviewCount: p.reviewCount,
      })),
      categories,
      total: products.length,
    });
  } catch (error) {
    console.error("GET /api/search/suggestions failed:", error);
    return NextResponse.json(
      { error: "Failed to load suggestions. Is DATABASE_URL configured?" },
      { status: 500 }
    );
  }
}
