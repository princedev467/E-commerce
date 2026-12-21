import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserOrders } from "@/lib/data";
import { normalizeRole, panelPathForRole, ROLE_LABELS } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/account");
  const role = normalizeRole(user.role);
  const orders = role === "buyer" ? await getUserOrders(user.id) : [];

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">My account</h1>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Name</dt><dd className="font-medium">{user.name}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-medium">{user.email}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Role</dt><dd className="font-medium">{ROLE_LABELS[role]}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Member since</dt><dd className="font-medium">{new Date(user.createdAt).toLocaleDateString("en-IN")}</dd></div>
          {role === "buyer" && (
            <div className="flex justify-between"><dt className="text-slate-500">Total orders</dt><dd className="font-medium">{orders.length}</dd></div>
          )}
        </dl>
      </div>
      <div className="mt-5 flex gap-3">
        <Link href={panelPathForRole(role)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">{ROLE_LABELS[role]} panel</Link>
        {role === "buyer" && (
          <>
            <Link href="/orders" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-500">View orders</Link>
            <Link href="/account/addresses" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-500">Saved addresses</Link>
          </>
        )}
      </div>
    </div>
  );
}
