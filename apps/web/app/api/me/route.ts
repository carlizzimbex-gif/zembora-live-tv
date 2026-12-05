import { currentUser } from "@clerk/nextjs/server";
import { getUserId } from "../../../lib/auth";
import { requireDatabase } from "../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ user: null });
  try {
    const user = await currentUser();
    const role = process.env.ADMIN_CLERK_USER_ID === userId ? "admin" : "viewer";
    const sql = requireDatabase();
    await sql`INSERT INTO app_users(clerk_user_id,email,display_name,role,status) VALUES(${userId},${user?.primaryEmailAddress?.emailAddress || ""},${user?.fullName || user?.firstName || "Zembora viewer"},${role},'active') ON CONFLICT(clerk_user_id) DO UPDATE SET email=EXCLUDED.email,display_name=EXCLUDED.display_name,role=EXCLUDED.role,updated_at=now()`;
    return NextResponse.json({ user: { id: userId, name: user?.fullName, email: user?.primaryEmailAddress?.emailAddress, role } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load account" }, { status: 503 });
  }
}