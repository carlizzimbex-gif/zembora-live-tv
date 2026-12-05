import { getUserId } from "../../../lib/auth";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";

export async function GET(request: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const mediaId = new URL(request.url).searchParams.get("media_id");
    if (!mediaId || !/^[0-9a-f-]{36}$/i.test(mediaId)) {
      return NextResponse.json({ error: "Valid media_id required" }, { status: 400 });
    }
    const sql = requireDatabase();
    const items = await sql`SELECT c.id,c.body,c.created_at,c.user_id FROM comments c JOIN media m ON m.id=c.media_id WHERE c.media_id=${mediaId} AND m.status='published' ORDER BY c.created_at ASC LIMIT 100`;
    return NextResponse.json({ items });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unable to load comments" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const body = await request.json();
    const mediaId = String(body.media_id || "");
    const comment = String(body.body || "").trim();
    if (!/^[0-9a-f-]{36}$/i.test(mediaId) || !comment || comment.length > 2000) {
      return NextResponse.json({ error: "A valid media id and comment (1–2000 characters) are required" }, { status: 400 });
    }
    const sql = requireDatabase();
    const rows = await sql`INSERT INTO comments(media_id,user_id,body) SELECT id,${userId},${comment} FROM media WHERE id=${mediaId} AND status='published' RETURNING id,body,created_at,user_id`;
    if (!rows.length) return NextResponse.json({ error: "Published content not found" }, { status: 404 });
    return NextResponse.json({ comment: rows[0] }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unable to post comment" }, { status: 503 });
  }
}
