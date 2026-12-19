import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForTracking } from "@/lib/data";
import { orderTrackingSummary } from "@/lib/orders";
import { normalizeRole } from "@/lib/roles";

/**
 * Tracking detail for one order. Only the customer who placed it (or an
 * admin) can read it; anyone else gets the same 404 as a missing order.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to track orders" },
      { status: 401 }
    );
  }
  const orderId = Number((await params).id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  try {
    const order = await getOrderForTracking(
      orderId,
      user.id,
      normalizeRole(user.role) === "admin"
    );
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({
      order,
      tracking: { status: order.status, summary: orderTrackingSummary(order.status) },
    });
  } catch (error) {
    console.error("GET /api/orders/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to load order tracking" },
      { status: 500 }
    );
  }
}
