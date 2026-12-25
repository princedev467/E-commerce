import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getCategories, getSellerDashboard } from "@/lib/data";
import { formatINR } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/stock";
import { PanelHeader, PanelLink, StatCard } from "@/components/Panel";
import ProductManager from "@/components/ProductManager";

export const dynamic = "force-dynamic";

export default async function SellerPanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/seller");
  if (normalizeRole(user.role) !== "seller") redirect("/");

  const [d, categories] = await Promise.all([
    getSellerDashboard(user.id),
    getCategories(),
  ]);

  return (
    <div>
      <PanelHeader role="seller" title="Seller dashboard" email={user.email}>
        <div className="flex gap-3">
          <PanelLink href="/products">View storefront</PanelLink>
          <PanelLink href="/account">Account</PanelLink>
        </div>
      </PanelHeader>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My products" value={String(d.products.length)} hint={`${d.stockUnits} units in stock`} />
        <StatCard label="Revenue" value={formatINR(d.revenueInPaise)} hint="Excludes cancelled orders" />
        <StatCard label="Units sold" value={String(d.unitsSold)} hint={`Across ${d.salesOrderCount} order(s)`} />
        <StatCard label="Low stock" value={String(d.lowStockCount)} hint={`Products with ${LOW_STOCK_THRESHOLD} or fewer units`} />
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900">My products</h2>
      <p className="mt-1 text-sm text-slate-500">
        Add products with multiple showcase images and colour variants, and
        edit or delete your own products and prices below. New products
        appear in the storefront immediately.
      </p>
      <div className="mt-4">
        <ProductManager
          products={d.products}
          categories={categories}
          apiPath="/api/seller/products"
          emptyMessage="You have no products yet. Add your first product above."
        />
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900">Recent sales</h2>
      {d.sales.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          No sales yet. When buyers order your products, those orders will appear here.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {d.sales.slice(0, 10).map((sale, i) => (
            <li key={`${sale.orderId}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
              <span>
                <span className="font-bold text-slate-900">Order #{sale.orderId}</span>
                <span className="ml-3 text-slate-500">{sale.productName} × {sale.quantity}</span>
                <span className="ml-3 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700">{sale.status}</span>
              </span>
              <span className="text-slate-500">
                {sale.buyerName} · {new Date(sale.createdAt).toLocaleDateString("en-IN")} ·{" "}
                <span className="font-bold text-slate-900">{formatINR(sale.priceInPaise * sale.quantity)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
