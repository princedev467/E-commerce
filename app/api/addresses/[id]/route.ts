import { NextResponse } from "next/server";
import { withBuyer } from "@/lib/buyer-api";
import {
  deleteSavedAddress,
  setDefaultAddress,
  updateSavedAddress,
} from "@/lib/addresses";
import { addressInputSchema } from "@/lib/validation";

/**
 * One saved address (buyer accounts only; every operation is scoped to
 * the owner, so another buyer's address id simply reads as not found).
 * PUT    /api/addresses/[id] — edit the address (isDefault moves the
 *        checkout default to it).
 * PATCH  /api/addresses/[id] — make it the default address.
 * DELETE /api/addresses/[id] — remove it; deleting the default
 *        promotes the most recently updated remaining address.
 */

function parseAddressId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const invalidId = () =>
  NextResponse.json({ error: "Invalid address id" }, { status: 400 });

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const addressId = parseAddressId((await params).id);
  if (addressId === null) return invalidId();
  return withBuyer(async (buyer) => {
    const body = await request.json().catch(() => null);
    const parsed = addressInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid address details",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }
    const result = await updateSavedAddress(buyer.id, addressId, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ address: result.address });
  });
}

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const addressId = parseAddressId((await params).id);
  if (addressId === null) return invalidId();
  return withBuyer(async (buyer) => {
    const result = await setDefaultAddress(buyer.id, addressId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ address: result.address });
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const addressId = parseAddressId((await params).id);
  if (addressId === null) return invalidId();
  return withBuyer(async (buyer) => {
    const result = await deleteSavedAddress(buyer.id, addressId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ removed: true });
  });
}
