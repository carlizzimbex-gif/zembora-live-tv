import { getAdminUserId } from "../../../../lib/auth";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../../lib/db";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try { const sql = requireDatabase(); const items = await sql`SELECT id,title,starts_at,ends_at,status,media_id FROM programs ORDER BY starts_at DESC LIMIT 300`; return NextResponse.json({ items }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load programmes" }, { status: 503 }); }
}
export async function POST(request: Request) {
  const userId = await getAdminUserId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim(), description = String(body.description || "").trim();
    const mediaId = body.media_id ? String(body.media_id) : null;
    const startsAt = new Date(body.starts_at), endsAt = body.ends_at ? new Date(body.ends_at) : null;
    if (!title || !body.starts_at || Number.isNaN(startsAt.getTime()) || (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt))) return NextResponse.json({ error: "Provide a title, valid start time and an end time later than the start." }, { status: 400 });
    const sql = requireDatabase();
    if (mediaId) { const media = await sql`SELECT id FROM media WHERE id=${mediaId} AND status='published' LIMIT 1`; if (!media.length) return NextResponse.json({ error: "Choose a published media item." }, { status: 400 }); }
    const rows = await sql`INSERT INTO programs(title,description,media_id,starts_at,ends_at,status,created_by) VALUES(${title.slice(0,200)},${description.slice(0,3000)},${mediaId},${startsAt.toISOString()},${endsAt ? endsAt.toISOString() : null},'published',${userId}) RETURNING id,title,starts_at,ends_at,status`;
    await sql`INSERT INTO audit_logs(actor_user_id,action,target_type,target_id,details) VALUES(${userId},'programme.created','programme',${String(rows[0].id)},jsonb_build_object('title',${title.slice(0,200)}))`;
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create programme" }, { status: 503 }); }
}
export async function PATCH(request: Request) {
  const userId = await getAdminUserId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json(), id = String(body.id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || body.status !== "cancelled") return NextResponse.json({ error: "Valid programme ID and cancelled status required" }, { status: 400 });
    const sql = requireDatabase();
    const rows = await sql`UPDATE programs SET status='cancelled' WHERE id=${id} AND status='published' RETURNING id,status`;
    if (!rows.length) return NextResponse.json({ error: "Published programme not found" }, { status: 404 });
    await sql`INSERT INTO audit_logs(actor_user_id,action,target_type,target_id) VALUES(${userId},'programme.cancelled','programme',${id})`;
    return NextResponse.json({ item: rows[0] });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update programme" }, { status: 503 }); }
}