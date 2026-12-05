import { auth } from "@clerk/nextjs/server";

export async function getUserId(): Promise<string | null> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) return null;
  const { userId } = await auth();
  return userId;
}

export async function getAdminUserId(): Promise<string | null> {
  const userId = await getUserId();
  return userId && process.env.ADMIN_CLERK_USER_ID === userId ? userId : null;
}
