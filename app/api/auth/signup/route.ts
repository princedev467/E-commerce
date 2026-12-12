import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, publicUser } from "@/lib/auth";
import { toDbRole } from "@/lib/roles";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid sign-up details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { name, email, password, accountType } = parsed.data;
  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(users)
      .values({ name, email: email.toLowerCase(), passwordHash, role: toDbRole(accountType) })
      .returning();
    await createSession(user);
    return NextResponse.json(
      { user: publicUser(user) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup failed:", error);
    return NextResponse.json({ error: "Sign-up failed. Please try again." }, { status: 500 });
  }
}
