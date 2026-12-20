import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForTracking } from "@/lib/data";
import { buildInvoicePdf, invoiceFileName } from "@/lib/invoice";
import { normalizeRole } from "@/lib/roles";

/**
 * Downloadable PDF invoice for one order, generated from the order's
 * live database row. Only the customer who placed it (or an admin)
 * can download it; anyone else gets the same 404 as a missing order.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to download invoices" },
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
    const pdf = buildInvoicePdf(order);
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invoiceFileName(order)}"`,
        "Content-Length": String(pdf.length),
        // An invoice contains the customer's address: never cache it shared.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/orders/[id]/invoice failed:", error);
    return NextResponse.json(
      { error: "Failed to generate invoice" },
      { status: 500 }
    );
  }
}
