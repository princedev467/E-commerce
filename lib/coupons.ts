import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons, type Coupon } from "@/db/schema";

export type CouponCheck =
  | { ok: true; coupon: Coupon; discountInPaise: number }
  | { ok: false; error: string };

/**
 * Discount for a coupon against a cart subtotal (paise).
 * Percent coupons take a share of the subtotal, capped at
 * maxDiscountInPaise when set; flat coupons take a fixed amount,
 * never more than the subtotal itself.
 */
export function computeDiscount(
  coupon: Coupon,
  subtotalInPaise: number
): number {
  let discount = 0;
  if (coupon.discountType === "percent") {
    discount = Math.floor((subtotalInPaise * coupon.discountValue) / 100);
    if (coupon.maxDiscountInPaise !== null) {
      discount = Math.min(discount, coupon.maxDiscountInPaise);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.max(0, Math.min(discount, subtotalInPaise));
}

/**
 * Look a coupon up by code (case-insensitive) and check it can be used
 * for the given subtotal: active, not expired, under its usage limit,
 * and the order meets its minimum spend. Used by both the validate
 * endpoint (so shoppers get a clear message) and order creation
 * (so the discount is always re-checked server-side).
 */
export async function findUsableCoupon(
  db: ReturnType<typeof getDb>,
  rawCode: string,
  subtotalInPaise: number
): Promise<CouponCheck> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a coupon code" };

  const [coupon] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);
  if (!coupon) return { ok: false, error: "This coupon code is not valid" };
  if (!coupon.active) return { ok: false, error: "This coupon is no longer active" };
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "This coupon has expired" };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { ok: false, error: "This coupon has reached its usage limit" };
  }
  if (subtotalInPaise < coupon.minOrderInPaise) {
    return {
      ok: false,
      error: `This coupon needs a minimum order of ${formatMinOrder(coupon.minOrderInPaise)}`,
    };
  }
  return {
    ok: true,
    coupon,
    discountInPaise: computeDiscount(coupon, subtotalInPaise),
  };
}

function formatMinOrder(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
