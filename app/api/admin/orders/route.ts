import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orders } from "@/db/schema";
import { withAdmin } from "@/lib/admin-api";
import { adminOrderStatusSchema } from "@/lib/validation";

/**
 * Admin order management: move any order to a new status
 * (pending / paid / shipped / delivered / cancelled). Payment status
 * follows the order: once an order is paid, shipped or delivered it is
 * recorded as paid; a pending cash-on-delivery order stays pending.
 */
export async function PUT(request: Request) {
  return withAdmin(async () => {
    const body = await request.json().catch(() => null);
    const parsed = adminOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order or status" }, { status: 400 });
    }
    const { orderId, status } = parsed.data;
    const db = getDb();
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const paymentStatus =
      status === "paid" || status === "shipped" || status === "delivered"
        ? "paid"
        : status === "pending" && order.paymentMethod === "cod"
          ? "pending"
          : order.paymentStatus;
    const [updated] = await db
      .update(orders)
      .set({ status, paymentStatus })
      .where(eq(orders.id, orderId))
      .returning();
    return NextResponse.json({
      order: { id: updated.id, status: updated.status, paymentStatus: updated.paymentStatus },
    });
  });
}
