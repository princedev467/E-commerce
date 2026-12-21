import { NextResponse } from "next/server";
import { authErrorResponse, requireBuyer } from "@/lib/auth";
import type { User } from "@/db/schema";

/**
 * Shared guard for buyer-only API routes (e.g. /api/addresses):
 * requires a buyer session and turns auth failures into the standard
 * 401/403 JSON response, mirroring withAdmin for /api/admin/*.
 */
export async function withBuyer(
  run: (buyer: User) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const buyer = await requireBuyer();
    return await run(buyer);
  } catch (error) {
    const res = authErrorResponse(error, ["buyer"]);
    if (res) return res;
    console.error("Buyer API failed:", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
