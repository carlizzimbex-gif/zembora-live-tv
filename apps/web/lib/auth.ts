import { auth } from "@clerk/nextjs/server";
import { db } from "./db";

export async function getUserId(): Promise<string | null> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) return null;
  const { userId } = await auth();
  if (!userId) return null;
  if (userId === process.env.ADMIN_CLERK_USER_ID) return userId;
  if (db) {
    try {
      const rows = await db`SELECT status FROM app_users WHERE clerk_user_id=${userId} LIMIT 1`;
      if (rows.length && rows[0].status === "suspended") return null;
    } catch {
      return null;
    }
  }
  return userId;
}

export async function getAdminUserId(): Promise<string | null> {
  const userId = await getUserId();
  return userId && process.env.ADMIN_CLERK_USER_ID === userId ? userId : null;
}