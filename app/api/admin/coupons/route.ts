import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons } from "@/db/schema";
import { withAdmin } from "@/lib/admin-api";
import { couponInputSchema, couponToggleSchema } from "@/lib/validation";

/**
 * Admin coupon management: create a coupon, switch one on/off, or delete
 * it. Checkout validation stays in lib/coupons and is unchanged.
 */
export async function POST(request: Request) {
  return withAdmin(async () => {
    const body = await request.json().catch(() => null);
    const parsed = couponInputSchema.safeParse(body);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Invalid coupon details";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    const data = parsed.data;
    const db = getDb();
    const [existing] = await db
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, data.code))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: `Coupon ${data.code} already exists` },
        { status: 409 }
      );
    }
    const [created] = await db
      .insert(coupons)
      .values({
        code: data.code,
        description: data.description,
        discountType: data.discountType,
        // Percent stays a percentage; flat arrives in rupees, stored paise.
        discountValue:
          data.discountType === "percent"
            ? Math.round(data.discountValue)
            : Math.round(data.discountValue * 100),
        minOrderInPaise: Math.round(data.minOrderRupees * 100),
        maxDiscountInPaise:
          data.maxDiscountRupees !== undefined
            ? Math.round(data.maxDiscountRupees * 100)
            : null,
        maxUses: data.maxUses ?? null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      })
      .returning();
    return NextResponse.json({ coupon: created }, { status: 201 });
  });
}

export async function PUT(request: Request) {
  return withAdmin(async () => {
    const body = await request.json().catch(() => null);
    const parsed = couponToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon" }, { status: 400 });
    }
    const db = getDb();
    const [updated] = await db
      .update(coupons)
      .set({ active: parsed.data.active })
      .where(eq(coupons.id, parsed.data.couponId))
      .returning();
    if (!updated) {
      return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
    }
    return NextResponse.json({ coupon: updated });
  });
}

export async function DELETE(request: Request) {
  return withAdmin(async () => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid coupon id" }, { status: 400 });
    }
    const db = getDb();
    const [deleted] = await db
      .delete(coupons)
      .where(eq(coupons.id, id))
      .returning({ id: coupons.id, code: coupons.code });
    if (!deleted) {
      return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted });
  });
}
