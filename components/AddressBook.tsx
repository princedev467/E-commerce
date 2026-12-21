"use client";

import { useState, type FormEvent } from "react";
import type { SavedAddress } from "@/db/schema";
import { LocationIcon } from "./icons";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

interface AddressForm {
  label: string;
  fullName: string;
  address: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

const emptyForm: AddressForm = {
  label: "",
  fullName: "",
  address: "",
  city: "",
  pincode: "",
  isDefault: false,
};

/** Default first, then most recently updated — mirrors the API order. */
function sortAddresses(list: SavedAddress[]): SavedAddress[] {
  return [...list].sort(
    (a, b) =>
      Number(b.isDefault) - Number(a.isDefault) ||
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

/**
 * The buyer's saved address book: add, edit, delete and choose the
 * default delivery address used (pre-selected) at checkout.
 */
export default function AddressBook({
  initialAddresses,
  maxAddresses,
}: {
  initialAddresses: SavedAddress[];
  maxAddresses: number;
}) {
  const [addresses, setAddresses] = useState(() =>
    sortAddresses(initialAddresses)
  );
  // null = form closed, "new" = adding, otherwise the id being edited.
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openNew() {
    setForm({ ...emptyForm, isDefault: addresses.length === 0 });
    setError(null);
    setEditing("new");
  }

  function openEdit(address: SavedAddress) {
    setForm({
      label: address.label,
      fullName: address.fullName,
      address: address.address,
      city: address.city,
      pincode: address.pincode,
      isDefault: address.isDefault,
    });
    setError(null);
    setEditing(address.id);
  }

  async function refresh() {
    const res = await fetch("/api/addresses");
    if (res.ok) {
      const data = await res.json();
      setAddresses(sortAddresses(data.addresses));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(
        editing === "new" ? "/api/addresses" : `/api/addresses/${editing}`,
        {
          method: editing === "new" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save this address. Please try again.");
        return;
      }
      setEditing(null);
      await refresh();
    } catch {
      setError("Could not save this address. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function makeDefault(address: SavedAddress) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/addresses/${address.id}`, {
        method: "PATCH",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not set the default address.");
        return;
      }
      await refresh();
    } catch {
      setError("Could not set the default address. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(address: SavedAddress) {
    if (
      !window.confirm(
        `Delete your saved "${address.label}" address? Past orders keep their own copy.`
      )
    ) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/addresses/${address.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not delete this address.");
        return;
      }
      if (editing === address.id) setEditing(null);
      await refresh();
    } catch {
      setError("Could not delete this address. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const set = (patch: Partial<AddressForm>) =>
    setForm((current) => ({ ...current, ...patch }));

  return (
    <div>
      {error && editing === null && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {addresses.length === 0 && editing === null ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <LocationIcon className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-800">
            No saved addresses yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Save a delivery address here and checkout will fill it in for
            you next time.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <li
              key={address.id}
              className={`rounded-2xl border bg-white p-5 ${
                address.isDefault
                  ? "border-indigo-300 ring-1 ring-indigo-100"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2">
                <LocationIcon className="h-5 w-5 shrink-0 text-indigo-500" />
                <span className="font-semibold text-slate-900">
                  {address.label}
                </span>
                {address.isDefault && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    Default
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-600">
                <span className="font-medium text-slate-800">
                  {address.fullName}
                </span>
                <br />
                {address.address}
                <br />
                {address.city} — {address.pincode}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => openEdit(address)}
                  disabled={busy}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-50"
                >
                  Edit
                </button>
                {!address.isDefault && (
                  <button
                    type="button"
                    onClick={() => makeDefault(address)}
                    disabled={busy}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-50"
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(address)}
                  disabled={busy}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-red-600 hover:border-red-400 hover:bg-red-50 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing === null ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={openNew}
            disabled={addresses.length >= maxAddresses}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300"
          >
            Add a new address
          </button>
          <p className="mt-2 text-xs text-slate-400">
            {addresses.length} of {maxAddresses} addresses saved. Your
            default address is pre-selected at checkout.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="font-semibold text-slate-900">
            {editing === "new" ? "Add a new address" : "Edit address"}
          </h2>
          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              value={form.label}
              onChange={(e) => set({ label: e.target.value })}
              required
              maxLength={40}
              placeholder="Label (e.g. Home, Office)"
              className={inputClass}
            />
            <input
              value={form.fullName}
              onChange={(e) => set({ fullName: e.target.value })}
              required
              placeholder="Full name"
              className={inputClass}
            />
            <input
              value={form.address}
              onChange={(e) => set({ address: e.target.value })}
              required
              placeholder="Address (house, street, area)"
              className={`${inputClass} sm:col-span-2`}
            />
            <input
              value={form.city}
              onChange={(e) => set({ city: e.target.value })}
              required
              placeholder="City"
              className={inputClass}
            />
            <input
              value={form.pincode}
              onChange={(e) => set({ pincode: e.target.value })}
              required
              pattern="[0-9]{6}"
              inputMode="numeric"
              placeholder="PIN code (6 digits)"
              className={inputClass}
            />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => set({ isDefault: e.target.checked })}
            />
            Make this my default address
          </label>
          <div className="mt-5 flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300"
            >
              {busy
                ? "Saving..."
                : editing === "new"
                  ? "Save address"
                  : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              disabled={busy}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
