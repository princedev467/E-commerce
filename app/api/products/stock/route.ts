import { NextResponse } from "next/server";
import { getProductStock } from "@/lib/data";

/**
 * GET /api/products/stock?ids=1,2,3
 * Live stock for a set of products, used by the cart and checkout to
 * warn before order placement when stock has dropped or sold out.
 * Products that no longer exist are simply absent from the map.
 * Order creation re-checks stock server-side regardless.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ids = [
    ...new Set(
      (searchParams.get("ids") ?? "")
        .split(",")
        .map((value) => Number(value.trim()))
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ].slice(0, 50);
  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Pass product ids as ?ids=1,2,3" },
      { status: 400 }
    );
  }
  try {
    const stock = await getProductStock(ids);
    return NextResponse.json({ stock });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not check stock. Please try again.",
      },
      { status: 500 }
    );
  }
}
