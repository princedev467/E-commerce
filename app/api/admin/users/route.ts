import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { withAdmin } from "@/lib/admin-api";
import { normalizeRole, toDbRole } from "@/lib/roles";
import { adminUserRoleSchema } from "@/lib/validation";

/**
 * Admin user/seller management: change an account's role.
 * Approving a seller = buyer -> seller; disabling a seller = seller ->
 * buyer (their products stay listed, admin-managed, but the seller panel
 * closes). An admin can never change their own role, so the store can
 * never be left without the signed-in admin.
 */
export async function PUT(request: Request) {
  return withAdmin(async (admin) => {
    const body = await request.json().catch(() => null);
    const parsed = adminUserRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user or role" }, { status: 400 });
    }
    const { userId, role } = parsed.data;
    if (userId === admin.id) {
      return NextResponse.json(
        { error: "You cannot change your own role" },
        { status: 400 }
      );
    }
    const db = getDb();
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (normalizeRole(target.role) === role) {
      return NextResponse.json(
        { error: `${target.name} is already a ${role}` },
        { status: 409 }
      );
    }
    const [updated] = await db
      .update(users)
      .set({ role: toDbRole(role) })
      .where(eq(users.id, userId))
      .returning();
    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: normalizeRole(updated.role),
      },
    });
  });
}
