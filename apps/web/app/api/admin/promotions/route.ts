import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../../lib/db";

async function isAdmin() {
  const { userId } = await auth();
  return !!userId && process.env.ADMIN_CLERK_USER_ID === userId;
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT id,contact_name,contact_email,contact_phone,promotion_type,description,content_url,status,created_at FROM promotion_requests ORDER BY created_at DESC LIMIT 100`;
    return NextResponse.json({ items });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load promotion requests" }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["reviewing", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Valid request ID and status are required" }, { status: 400 });
    }
    const sql = requireDatabase();
    const rows = await sql`UPDATE promotion_requests SET status=${status} WHERE id=${id} RETURNING id,status`;
    if (!rows.length) return NextResponse.json({ error: "Promotion request not found" }, { status: 404 });
    return NextResponse.json({ item: rows[0] });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update request" }, { status: 503 });
  }
}
