import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ user: null });
  const user = await currentUser();
  const role = process.env.ADMIN_CLERK_USER_ID === userId ? "admin" : "viewer";
  return NextResponse.json({ user: { id: userId, name: user?.fullName, email: user?.primaryEmailAddress?.emailAddress, role } });
}
