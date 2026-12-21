import Link from "next/link";
import { redirect } from "next/navigation";
import AddressBook from "@/components/AddressBook";
import { getCurrentUser } from "@/lib/auth";
import { listSavedAddresses, MAX_SAVED_ADDRESSES } from "@/lib/addresses";
import { normalizeRole, panelPathForRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function SavedAddressesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/account/addresses");
  const role = normalizeRole(user.role);
  // The address book belongs to shopping, so only buyers have one.
  if (role !== "buyer") redirect(panelPathForRole(role));

  const addresses = await listSavedAddresses(user.id);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/account"
        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
      >
        ← My account
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        Saved addresses
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Your default address is pre-selected at checkout, so you do not
        have to type it again for every order.
      </p>
      <div className="mt-6">
        <AddressBook
          initialAddresses={addresses}
          maxAddresses={MAX_SAVED_ADDRESSES}
        />
      </div>
    </div>
  );
}
