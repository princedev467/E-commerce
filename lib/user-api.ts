import { NextResponse } from "next/server";
import { authErrorResponse, requireUser } from "@/lib/auth";
import type { User } from "@/db/schema";

/**
 * Shared guard for signed-in-user API routes (e.g. /api/account/*):
 * any role may use them, and auth failures become the standard 401
 * JSON response, mirroring withBuyer/withAdmin.
 */
export async function withUser(
  run: (user: User) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const user = await requireUser();
    return await run(user);
  } catch (error) {
    const res = authErrorResponse(error, ["buyer", "seller", "admin"]);
    if (res) return res;
    console.error("User API failed:", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
