import { NextResponse } from "next/server";
import { publicUser } from "@/lib/auth";
import { updateProfile } from "@/lib/profile";
import { withUser } from "@/lib/user-api";
import { profileUpdateSchema } from "@/lib/validation";

/**
 * PATCH /api/account/profile — update the signed-in user's own name
 * and email (any role). Changing the email requires the current
 * password and an email no other account uses; see lib/profile.
 */
export function PATCH(request: Request) {
  return withUser(async (user) => {
    const body = await request.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid profile details",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }
    const result = await updateProfile(user, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({ user: publicUser(result.user) });
  });
}
