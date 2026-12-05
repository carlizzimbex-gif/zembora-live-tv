import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT clerk_user_id,email,display_name,role,status,created_at,updated_at FROM app_users ORDER BY created_at DESC LIMIT 500`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load users" }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  const adminId = await getAdminUserId();
  if (!adminId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const targetId = String(body.user_id || "");
    const status = String(body.status || "");
    if (!targetId || targetId === adminId || !["active","suspended"].includes(status)) return NextResponse.json({ error: "Choose a viewer and a valid account status." }, { status: 400 });
    const sql = requireDatabase();
    const rows = await sql`UPDATE app_users SET status=${status},updated_at=now() WHERE clerk_user_id=${targetId} AND role='viewer' RETURNING clerk_user_id,status`;
    if (!rows.length) return NextResponse.json({ error: "Viewer account not found." }, { status: 404 });
    await sql`INSERT INTO audit_logs(actor_user_id,action,target_type,target_id,details) VALUES(${adminId},${status === "suspended" ? "user.suspended" : "user.reactivated"},'user',${targetId},jsonb_build_object('status',${status}))`;
    return NextResponse.json({ item: rows[0] });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update user" }, { status: 503 }); }
}