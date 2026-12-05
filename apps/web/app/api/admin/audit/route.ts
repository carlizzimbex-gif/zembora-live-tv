import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT id,actor_user_id,action,target_type,target_id,details,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 200`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load audit log" }, { status: 503 }); }
}