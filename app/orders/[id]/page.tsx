import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForTracking } from "@/lib/data";
import { formatINR } from "@/lib/format";
import { orderTrackingSummary } from "@/lib/orders";
import { normalizeRole } from "@/lib/roles";
import {
  OrderStatusBadge,
  OrderTrackingTimeline,
} from "@/components/OrderTracking";
import { GiftIcon, TruckIcon } from "@/components/icons";
import { hasGiftOptions } from "@/lib/gift";
import DownloadInvoiceButton from "@/components/DownloadInvoiceButton";

export const dynamic = "force-dynamic";

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=/orders/${orderId}`);

  const order = await getOrderForTracking(
    orderId,
    user.id,
    normalizeRole(user.role) === "admin"
  );
  if (!order) notFound();

  const subtotalInPaise = order.items.reduce(
    (sum, item) => sum + item.priceInPaise * item.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/orders"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← My orders
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <TruckIcon className="h-7 w-7 text-indigo-600" />
          Track order #{order.id}
        </h1>
        <span className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <DownloadInvoiceButton orderId={order.id} />
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Placed {new Date(order.createdAt).toLocaleString("en-IN")} ·{" "}
        {orderTrackingSummary(order.status)}
      </p>

      <section
        aria-label="Delivery progress"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <OrderTrackingTimeline status={order.status} placedAt={order.createdAt} />
        {order.status !== "cancelled" && order.status !== "delivered" && (
          <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            This page always shows the latest status saved for your order —
            refresh it any time to check for updates.
          </p>
        )}
      </section>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Delivery address</h2>
          <address className="mt-2 text-sm not-italic leading-relaxed text-slate-600">
            {order.shippingName}
            <br />
            {order.shippingAddress}
            <br />
            {order.shippingCity} - {order.shippingPincode}
          </address>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Payment</h2>
          <dl className="mt-2 space-y-1.5 text-sm text-slate-600">
            <div className="flex justify-between">
              <dt>Method</dt>
              <dd className="font-medium capitalize text-slate-900">
                {order.paymentMethod === "cod"
                  ? "Cash on delivery"
                  : order.paymentMethod}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Status</dt>
              <dd className="font-medium capitalize text-slate-900">
                {order.paymentStatus}
              </dd>
            </div>
            {order.paymentMethod === "cod" &&
              order.paymentStatus !== "paid" &&
              order.status !== "cancelled" && (
                <p className="pt-1 text-xs text-slate-500">
                  Please keep {formatINR(order.totalInPaise)} ready to pay
                  when your order arrives.
                </p>
              )}
          </dl>
        </section>
      </div>

      {hasGiftOptions(order) && (
        <section className="mt-5 rounded-2xl border border-pink-200 bg-pink-50 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-pink-900">
            <GiftIcon className="h-5 w-5 text-pink-600" /> Gift options
          </h2>
          <p className="mt-1.5 text-sm text-pink-800">
            {order.giftWrap
              ? "This order will be gift wrapped."
              : "A gift message card is included with this order."}
          </p>
          {order.giftMessage && (
            <blockquote className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm italic text-slate-700">
              “{order.giftMessage}”
            </blockquote>
          )}
        </section>
      )}

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900">
          Items ({order.items.reduce((sum, item) => sum + item.quantity, 0)})
        </h2>
        <ul className="mt-4 space-y-4">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt=""
                  width={56}
                  height={56}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="h-14 w-14 shrink-0 rounded-xl bg-slate-100" />
              )}
              <span className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.productId}`}
                  className="block truncate font-medium text-slate-900 hover:text-indigo-700"
                >
                  {item.productName}
                </Link>
                <span className="text-sm text-slate-500">
                  {formatINR(item.priceInPaise)} × {item.quantity}
                </span>
              </span>
              <span className="font-medium text-slate-900">
                {formatINR(item.priceInPaise * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <dt>Subtotal</dt>
            <dd>{formatINR(subtotalInPaise)}</dd>
          </div>
          {order.discountInPaise > 0 && (
            <div className="flex justify-between font-medium text-emerald-700">
              <dt>Coupon {order.couponCode ?? ""} saved</dt>
              <dd>−{formatINR(order.discountInPaise)}</dd>
            </div>
          )}
          {order.giftWrapFeeInPaise > 0 && (
            <div className="flex justify-between text-slate-600">
              <dt>Gift wrapping</dt>
              <dd>{formatINR(order.giftWrapFeeInPaise)}</dd>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-slate-900">
            <dt>Total</dt>
            <dd>{formatINR(order.totalInPaise)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
