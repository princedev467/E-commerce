import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { withAdmin } from "@/lib/admin-api";
import { restockSchema } from "@/lib/validation";

/**
 * Admin quick restock from the inventory alerts: adds units to a
 * product's stock in one atomic update (stock = stock + N), so a sale
 * landing at the same moment is never overwritten. Full product edits
 * still go through /api/admin/products.
 */
export async function PATCH(request: Request) {
  return withAdmin(async () => {
    const body = await request.json().catch(() => null);
    const parsed = restockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid restock" },
        { status: 400 }
      );
    }
    const { productId, addUnits } = parsed.data;

    const db = getDb();
    const [updated] = await db
      .update(products)
      .set({
        stock: sql`${products.stock} + ${addUnits}`,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning({ id: products.id, name: products.name, stock: products.stock });

    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  });
}
