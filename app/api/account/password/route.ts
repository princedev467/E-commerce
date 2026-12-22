import { NextResponse } from "next/server";
import { changePassword } from "@/lib/profile";
import { withUser } from "@/lib/user-api";
import { changePasswordSchema } from "@/lib/validation";

/**
 * PATCH /api/account/password — change the signed-in user's own
 * password (any role) after verifying the current one; the new
 * password must differ and be confirmed. See lib/profile.
 */
export function PATCH(request: Request) {
  return withUser(async (user) => {
    const body = await request.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid password details",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }
    const result = await changePassword(user, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ ok: true });
  });
}
