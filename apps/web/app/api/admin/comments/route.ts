import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT c.id,c.body,c.user_id,c.created_at,c.moderation_status,m.title AS media_title FROM comments c LEFT JOIN media m ON m.id=c.media_id ORDER BY c.created_at DESC LIMIT 300`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load comments" }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  const adminId = await getAdminUserId();
  if (!adminId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !["visible","hidden"].includes(status)) return NextResponse.json({ error: "Valid comment ID and moderation status required" }, { status: 400 });
    const sql = requireDatabase();
    const rows = await sql`UPDATE comments SET moderation_status=${status} WHERE id=${id} RETURNING id,moderation_status`;
    if (!rows.length) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    await sql`INSERT INTO audit_logs(actor_user_id,action,target_type,target_id,details) VALUES(${adminId},${status === "hidden" ? "comment.hidden" : "comment.restored"},'comment',${id},jsonb_build_object('status',${status}))`;
    return NextResponse.json({ item: rows[0] });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to moderate comment" }, { status: 503 }); }
}