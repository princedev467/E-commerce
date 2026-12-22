import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { users, type User } from "@/db/schema";
import { createSession, hashPassword, verifyPassword } from "@/lib/auth";
import type {
  ChangePasswordInput,
  ProfileUpdateInput,
} from "@/lib/validation";

/**
 * User profile page logic, shared by every role (buyer, seller, admin).
 * Every update is scoped to the signed-in user's own row — the user id
 * always comes from the session, never from the request body.
 */

export type ProfileResult =
  | { ok: true; user: User }
  | { ok: false; error: string; status: number };

/**
 * Update the display name and email. The email is stored lowercase (as
 * at sign-up) and must not belong to another account; changing it
 * requires the current password, so a borrowed session cannot quietly
 * take over the account's sign-in address. The session cookie is
 * re-issued afterwards so it carries the new email.
 */
export async function updateProfile(
  user: User,
  input: ProfileUpdateInput
): Promise<ProfileResult> {
  const email = input.email.toLowerCase();
  const emailChanged = email !== user.email.toLowerCase();

  if (emailChanged) {
    if (!input.currentPassword) {
      return {
        ok: false,
        error: "Enter your current password to change your email",
        status: 400,
      };
    }
    if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
      return { ok: false, error: "Current password is incorrect", status: 403 };
    }
    const db = getDb();
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), ne(users.id, user.id)))
      .limit(1);
    if (taken) {
      return {
        ok: false,
        error: "An account with this email already exists",
        status: 409,
      };
    }
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ name: input.name, email })
    .where(eq(users.id, user.id))
    .returning();
  await createSession(updated);
  return { ok: true, user: updated };
}

/**
 * Change the password after verifying the current one. The session
 * cookie is re-issued so this device stays signed in; sessions are
 * stateless JWTs, so other devices stay signed in until their cookie
 * expires (7 days) — the UI says so instead of promising a sign-out
 * everywhere the app cannot enforce.
 */
export async function changePassword(
  user: User,
  input: ChangePasswordInput
): Promise<ProfileResult> {
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    return { ok: false, error: "Current password is incorrect", status: 403 };
  }
  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(input.newPassword) })
    .where(eq(users.id, user.id))
    .returning();
  await createSession(updated);
  return { ok: true, user: updated };
}
