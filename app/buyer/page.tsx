import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getBuyerOverview } from "@/lib/data";
import { formatINR } from "@/lib/format";
import { PanelHeader, PanelLink, StatCard } from "@/components/Panel";
import { OrderStatusBadge } from "@/components/OrderTracking";

export const dynamic = "force-dynamic";

export default async function BuyerPanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/buyer");
  if (normalizeRole(user.role) !== "buyer") redirect("/");

  const { orders, orderCount, spentInPaise, wishlistCount } = await getBuyerOverview(user.id);
  const recent = orders.slice(0, 3);

  return (
    <div>
      <PanelHeader role="buyer" title={`Welcome, ${user.name.split(" ")[0]}`} email={user.email}>
        <div className="flex gap-3">
          <PanelLink href="/products" primary>Continue shopping</PanelLink>
          <PanelLink href="/account">Account</PanelLink>
        </div>
      </PanelHeader>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders placed" value={String(orderCount)} />
        <StatCard label="Total spent" value={formatINR(spentInPaise)} hint="Excludes cancelled orders" />
        <StatCard label="Wishlist items" value={String(wishlistCount)} />
      </div>

      <div className="mt-6 flex gap-3">
        <PanelLink href="/orders">My orders</PanelLink>
        <PanelLink href="/wishlist">My wishlist</PanelLink>
        <PanelLink href="/cart">My cart</PanelLink>
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900">Recent orders</h2>
      {recent.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          No orders yet. <Link href="/products" className="font-medium text-indigo-600 hover:underline">Browse products</Link> to place your first order.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {recent.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
              <span>
                <span className="font-bold text-slate-900">Order #{order.id}</span>
                <span className="ml-3 text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                <span className="ml-3"><OrderStatusBadge status={order.status} /></span>
              </span>
              <span className="flex items-center gap-4">
                <span className="font-bold text-slate-900">{formatINR(order.totalInPaise)}</span>
                <Link href={`/orders/${order.id}`} className="font-medium text-indigo-600 hover:underline">Track order</Link>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
