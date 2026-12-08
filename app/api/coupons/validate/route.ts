import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { findUsableCoupon } from "@/lib/coupons";
import { formatINR } from "@/lib/format";

/**
 * GET /api/coupons/validate?code=WELCOME10&subtotal=250000
 * Checks a coupon code against the current cart subtotal (paise) and,
 * when valid, returns the discount it would give. Order creation
 * re-validates the code server-side, so this is a preview only.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code") ?? "";
  const subtotal = Number(searchParams.get("subtotal") ?? "0");
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return NextResponse.json(
      { error: "Add items to your cart before applying a coupon" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const result = await findUsableCoupon(db, code, Math.round(subtotal));
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const { coupon, discountInPaise } = result;
    return NextResponse.json({
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
      discountInPaise,
      discountFormatted: formatINR(discountInPaise),
    });
  } catch (error) {
    console.error("GET /api/coupons/validate failed:", error);
    return NextResponse.json(
      { error: "Could not check the coupon. Please try again." },
      { status: 500 }
    );
  }
}
