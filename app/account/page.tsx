import Link from "next/link";
import { redirect } from "next/navigation";
import ProfileSettings from "@/components/ProfileSettings";
import { getCurrentUser } from "@/lib/auth";
import { getUserOrders } from "@/lib/data";
import { normalizeRole, panelPathForRole, ROLE_LABELS } from "@/lib/roles";

export const dynamic = "force-dynamic";

/** Initials for the profile avatar, e.g. "Prince Movaliya" -> "PM". */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/**
 * User profile page (every role): account summary plus editable
 * profile details and change-password forms. Buyers also get their
 * order count and links to orders and the saved address book.
 */
export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/account");
  const role = normalizeRole(user.role);
  const orders = role === "buyer" ? await getUserOrders(user.id) : [];

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">My profile</h1>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white"
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-slate-900">{user.name}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
              {ROLE_LABELS[role]}
            </span>
            <span>
              Member since{" "}
              {new Date(user.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            {role === "buyer" && <span>{orders.length} orders placed</span>}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href={panelPathForRole(role)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          {ROLE_LABELS[role]} panel
        </Link>
        {role === "buyer" && (
          <>
            <Link
              href="/orders"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-500"
            >
              View orders
            </Link>
            <Link
              href="/account/addresses"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-500"
            >
              Saved addresses
            </Link>
          </>
        )}
      </div>

      <div className="mt-5">
        <ProfileSettings initialName={user.name} initialEmail={user.email} />
      </div>
    </div>
  );
}
