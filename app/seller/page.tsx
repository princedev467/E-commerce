import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { getSellerDashboard } from "@/lib/data";
import { formatINR } from "@/lib/format";
import { PanelHeader, PanelLink, StatCard } from "@/components/Panel";

export const dynamic = "force-dynamic";

export default async function SellerPanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/seller");
  if (normalizeRole(user.role) !== "seller") redirect("/");

  const d = await getSellerDashboard(user.id);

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
        <StatCard label="Low stock" value={String(d.lowStockCount)} hint="Products with 5 or fewer units" />
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900">My products</h2>
      {d.products.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
          You have no products yet. Products assigned to your seller account will appear here with their price and stock.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
              </tr>
            </thead>
            <tbody>
              {d.products.map((product) => (
                <tr key={product.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/products/${product.id}`} className="font-medium text-slate-800 hover:text-indigo-700">{product.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{product.category}</td>
                  <td className="px-4 py-3 font-medium">{formatINR(product.priceInPaise)}</td>
                  <td className={`px-4 py-3 font-medium ${product.stock <= 5 ? "text-red-600" : "text-slate-700"}`}>{product.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
