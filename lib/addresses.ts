import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { savedAddresses, type SavedAddress } from "@/db/schema";
import type { AddressInput } from "@/lib/validation";

/**
 * Saved address book: a buyer keeps up to MAX_SAVED_ADDRESSES delivery
 * addresses, exactly one of which is the default (pre-selected at
 * checkout). The first address saved becomes the default automatically;
 * deleting the default promotes the most recently updated remaining one.
 * Every query is scoped to the owning user, so one buyer can never read
 * or change another buyer's addresses.
 */
export const MAX_SAVED_ADDRESSES = 10;

type Db = ReturnType<typeof getDb>;

/** Default first, then most recently updated. */
export async function listSavedAddresses(
  userId: number
): Promise<SavedAddress[]> {
  return getDb()
    .select()
    .from(savedAddresses)
    .where(eq(savedAddresses.userId, userId))
    .orderBy(desc(savedAddresses.isDefault), desc(savedAddresses.updatedAt));
}

/** Clear the current default inside a transaction before setting a new one. */
async function clearDefault(tx: Db, userId: number) {
  await tx
    .update(savedAddresses)
    .set({ isDefault: false })
    .where(
      and(
        eq(savedAddresses.userId, userId),
        eq(savedAddresses.isDefault, true)
      )
    );
}

export type AddressResult =
  | { ok: true; address: SavedAddress }
  | { ok: false; status: number; error: string };

export async function createSavedAddress(
  userId: number,
  input: AddressInput
): Promise<AddressResult> {
  const db = getDb();
  const existing = await listSavedAddresses(userId);
  if (existing.length >= MAX_SAVED_ADDRESSES) {
    return {
      ok: false,
      status: 409,
      error: `You can save up to ${MAX_SAVED_ADDRESSES} addresses. Delete one first.`,
    };
  }
  const makeDefault = input.isDefault || existing.length === 0;
  const address = await db.transaction(async (tx) => {
    if (makeDefault) await clearDefault(tx as unknown as Db, userId);
    const [created] = await tx
      .insert(savedAddresses)
      .values({ userId, ...input, isDefault: makeDefault })
      .returning();
    return created;
  });
  return { ok: true, address };
}

export async function updateSavedAddress(
  userId: number,
  addressId: number,
  input: AddressInput
): Promise<AddressResult> {
  const db = getDb();
  const address = await db.transaction(async (tx) => {
    if (input.isDefault) await clearDefault(tx as unknown as Db, userId);
    const [updated] = await tx
      .update(savedAddresses)
      .set({ ...input, updatedAt: new Date() })
      .where(
        and(
          eq(savedAddresses.id, addressId),
          eq(savedAddresses.userId, userId)
        )
      )
      .returning();
    return updated ?? null;
  });
  if (!address) {
    return { ok: false, status: 404, error: "Saved address not found" };
  }
  // If the buyer unticked "default" on their only default, keep exactly
  // one default by re-promoting this address.
  if (!input.isDefault) {
    const remaining = await listSavedAddresses(userId);
    if (!remaining.some((a) => a.isDefault)) {
      return setDefaultAddress(userId, addressId);
    }
  }
  return { ok: true, address };
}

export async function setDefaultAddress(
  userId: number,
  addressId: number
): Promise<AddressResult> {
  const db = getDb();
  const address = await db.transaction(async (tx) => {
    const [owned] = await tx
      .select()
      .from(savedAddresses)
      .where(
        and(
          eq(savedAddresses.id, addressId),
          eq(savedAddresses.userId, userId)
        )
      )
      .limit(1);
    if (!owned) return null;
    await clearDefault(tx as unknown as Db, userId);
    const [updated] = await tx
      .update(savedAddresses)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(eq(savedAddresses.id, addressId))
      .returning();
    return updated;
  });
  if (!address) {
    return { ok: false, status: 404, error: "Saved address not found" };
  }
  return { ok: true, address };
}

export async function deleteSavedAddress(
  userId: number,
  addressId: number
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const db = getDb();
  const deleted = await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(savedAddresses)
      .where(
        and(
          eq(savedAddresses.id, addressId),
          eq(savedAddresses.userId, userId)
        )
      )
      .returning();
    if (!removed) return null;
    if (removed.isDefault) {
      // Promote the most recently updated remaining address, if any.
      const [next] = await tx
        .select()
        .from(savedAddresses)
        .where(eq(savedAddresses.userId, userId))
        .orderBy(desc(savedAddresses.updatedAt))
        .limit(1);
      if (next) {
        await tx
          .update(savedAddresses)
          .set({ isDefault: true })
          .where(eq(savedAddresses.id, next.id));
      }
    }
    return removed;
  });
  if (!deleted) {
    return { ok: false, status: 404, error: "Saved address not found" };
  }
  return { ok: true };
}

/**
 * Checkout's "save this address for next time": stores the shipping
 * address under the given label unless an identical one is already
 * saved or the address book is full. Never blocks the order itself.
 */
export async function saveAddressFromCheckout(
  userId: number,
  label: string,
  shipping: {
    fullName: string;
    address: string;
    city: string;
    pincode: string;
  }
): Promise<void> {
  const existing = await listSavedAddresses(userId);
  const identical = existing.some(
    (a) =>
      a.fullName === shipping.fullName &&
      a.address === shipping.address &&
      a.city === shipping.city &&
      a.pincode === shipping.pincode
  );
  if (identical || existing.length >= MAX_SAVED_ADDRESSES) return;
  await createSavedAddress(userId, {
    label,
    ...shipping,
    isDefault: existing.length === 0,
  });
}
