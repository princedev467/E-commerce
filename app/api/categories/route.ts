import { NextResponse } from "next/server";
import { getCategories } from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * GET /api/categories — distinct product categories from the database.
 * Used by the header menu so category links are dynamic, never hardcoded.
 */
export async function GET() {
  try {
    return NextResponse.json({ categories: await getCategories() });
  } catch {
    return NextResponse.json({ categories: [] });
  }
}
