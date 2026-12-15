import { NextResponse } from "next/server";
import { authErrorResponse, requireAdmin } from "@/lib/auth";
import type { User } from "@/db/schema";

/**
 * Shared guard for every /api/admin/* route: requires an admin session
 * and turns auth failures into the standard 401/403 JSON response.
 */
export async function withAdmin(
  run: (admin: User) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const admin = await requireAdmin();
    return await run(admin);
  } catch (error) {
    const res = authErrorResponse(error, ["admin"]);
    if (res) return res;
    console.error("Admin API failed:", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
