import { NextResponse } from "next/server";
import { eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { coupons, orders, orderItems, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { findUsableCoupon } from "@/lib/coupons";
import { getUserOrders } from "@/lib/data";
import { checkoutSchema } from "@/lib/validation";
import { saveAddressFromCheckout } from "@/lib/addresses";
import { giftWrapFeeInPaise } from "@/lib/gift";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to view orders" }, { status: 401 });
  }
  try {
    const list = await getUserOrders(user.id);
    return NextResponse.json({ orders: list });
  } catch (error) {
    console.error("GET /api/orders failed:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to place an order" },
      { status: 401 }
    );
  }

  if (normalizeRole(user.role) !== "buyer") {
    return NextResponse.json(
      { error: "Only buyer accounts can place orders" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checkout details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  try {
    const db = getDb();
    const ids = data.items.map((i) => i.productId);
    const rows = await db
      .select()
      .from(products)
      .where(inArray(products.id, ids));
    if (rows.length !== ids.length) {
      return NextResponse.json(
        { error: "One or more products in your cart no longer exist" },
        { status: 400 }
      );
    }

    let totalInPaise = 0;
    for (const item of data.items) {
      const product = rows.find((r) => r.id === item.productId)!;
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Only ${product.stock} unit(s) of "${product.name}" are in stock` },
          { status: 400 }
        );
      }
      totalInPaise += product.priceInPaise * item.quantity;
    }

    // A coupon is re-validated here against the live catalogue, so the
    // discount can never be trusted from the client alone.
    let discountInPaise = 0;
    let couponCode: string | null = null;
    if (data.couponCode) {
      const check = await findUsableCoupon(db, data.couponCode, totalInPaise);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      discountInPaise = check.discountInPaise;
      couponCode = check.coupon.code;
      totalInPaise -= discountInPaise;
    }

    // Gift wrapping is priced here from the shared fee, never from a
    // client-sent amount, and added after any coupon discount (the
    // coupon discounts the items subtotal only).
    const giftFeeInPaise = giftWrapFeeInPaise(data.giftWrap);
    totalInPaise += giftFeeInPaise;

    // COD orders stay "pending"; card/UPI use the built-in simulated payment
    // step and are recorded as paid. Swap this block for a real payment
    // provider (Razorpay/Stripe) in production.
    const isCod = data.paymentMethod === "cod";

    const [order] = await db
      .insert(orders)
      .values({
        userId: user.id,
        status: isCod ? "pending" : "paid",
        totalInPaise,
        couponCode,
        discountInPaise,
        giftWrap: data.giftWrap,
        giftWrapFeeInPaise: giftFeeInPaise,
        giftMessage: data.giftMessage ?? null,
        paymentMethod: data.paymentMethod,
        paymentStatus: isCod ? "pending" : "paid",
        shippingName: data.shippingName,
        shippingAddress: data.shippingAddress,
        shippingCity: data.shippingCity,
        shippingPincode: data.shippingPincode,
      })
      .returning();

    const productById = new Map(rows.map((r) => [r.id, r]));
    // Batch the item rows in one insert and run the stock/coupon updates
    // together instead of two sequential queries per cart item.
    await Promise.all([
      db.insert(orderItems).values(
        data.items.map((item) => {
          const product = productById.get(item.productId)!;
          return {
            orderId: order.id,
            productId: product.id,
            productName: product.name,
            quantity: item.quantity,
            priceInPaise: product.priceInPaise,
          };
        })
      ),
      ...data.items.map((item) => {
        const product = productById.get(item.productId)!;
        return db
          .update(products)
          .set({ stock: product.stock - item.quantity })
          .where(eq(products.id, product.id));
      }),
      ...(couponCode
        ? [
            db
              .update(coupons)
              .set({ usedCount: sql`${coupons.usedCount} + 1` })
              .where(eq(coupons.code, couponCode)),
          ]
        : []),
    ]);

    // "Save this address for next time" — best effort only: a full or
    // duplicate address book must never fail a placed order.
    if (data.saveAddressLabel) {
      try {
        await saveAddressFromCheckout(user.id, data.saveAddressLabel, {
          fullName: data.shippingName,
          address: data.shippingAddress,
          city: data.shippingCity,
          pincode: data.shippingPincode,
        });
      } catch (err) {
        console.error("Saving checkout address failed:", err);
      }
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders failed:", error);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
