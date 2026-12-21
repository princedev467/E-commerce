import { NextResponse } from "next/server";
import { withBuyer } from "@/lib/buyer-api";
import { createSavedAddress, listSavedAddresses } from "@/lib/addresses";
import { addressInputSchema } from "@/lib/validation";

/**
 * Saved address book API (buyer accounts only, like checkout).
 * GET  /api/addresses — the signed-in buyer's saved addresses,
 *      default first.
 * POST /api/addresses — save a new address; the first one saved (or
 *      one sent with isDefault) becomes the checkout default.
 */

export function GET() {
  return withBuyer(async (buyer) => {
    const addresses = await listSavedAddresses(buyer.id);
    return NextResponse.json({ addresses });
  });
}

export function POST(request: Request) {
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
    const result = await createSavedAddress(buyer.id, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ address: result.address }, { status: 201 });
  });
}
