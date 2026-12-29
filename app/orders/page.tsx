import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserOrders } from "@/lib/data";
import { formatINR } from "@/lib/format";
import {
  OrderStatusBadge,
  OrderTrackingTimeline,
} from "@/components/OrderTracking";
import DownloadInvoiceButton from "@/components/DownloadInvoiceButton";
import { GiftIcon } from "@/components/icons";
import { hasGiftOptions } from "@/lib/gift";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/orders");

  const orders = await getUserOrders(user.id);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">My orders</h1>
      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-500">You have not placed any orders yet.</p>
          <Link href="/products" className="mt-4 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700">
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-5">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-slate-900">Order #{order.id}</span>
                  <span className="ml-3 text-sm text-slate-400">
                    {new Date(order.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                    {order.paymentMethod} · {order.paymentStatus}
                  </span>
                  {hasGiftOptions(order) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-xs font-semibold text-pink-700">
                      <GiftIcon className="h-3.5 w-3.5" />
                      {order.giftWrap ? "Gift wrapped" : "Gift message"}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-5 max-w-md">
                <OrderTrackingTimeline status={order.status} compact />
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <Link href={`/products/${item.productId}`} className="text-slate-600 hover:text-indigo-700">
                      {item.productName} × {item.quantity}
                    </Link>
                    <span className="font-medium">{formatINR(item.priceInPaise * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="text-slate-500">
                  Deliver to: {order.shippingName}, {order.shippingCity} - {order.shippingPincode}
                </span>
                <span className="text-right">
                  {order.giftWrapFeeInPaise > 0 && (
                    <span className="mr-3 text-slate-500">
                      Gift wrapping {formatINR(order.giftWrapFeeInPaise)}
                    </span>
                  )}
                  {order.discountInPaise > 0 && order.couponCode && (
                    <span className="mr-3 font-medium text-emerald-700">
                      Coupon {order.couponCode} · saved {formatINR(order.discountInPaise)}
                    </span>
                  )}
                  <span className="font-bold text-slate-900">Total: {formatINR(order.totalInPaise)}</span>
                  <span className="ml-4 inline-flex gap-2 align-middle">
                    <DownloadInvoiceButton orderId={order.id} />
                    <Link href={`/orders/${order.id}`} className="rounded-lg bg-indigo-600 px-3.5 py-1.5 font-medium text-white hover:bg-indigo-700">
                      Track order
                    </Link>
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
