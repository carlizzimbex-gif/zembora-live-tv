import { getUserId } from "../../../lib/auth";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const sql = requireDatabase();
    const rows = await sql`SELECT media_id,user_id FROM likes WHERE media_id IS NOT NULL`;
    const counts: Record<string, number> = {};
    const liked: Record<string, boolean> = {};
    for (const row of rows) {
      const id = String(row.media_id);
      counts[id] = (counts[id] || 0) + 1;
      if (row.user_id === userId) liked[id] = true;
    }
    return NextResponse.json({ counts, liked });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unable to load likes" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const body = await request.json();
    const mediaId = String(body.media_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(mediaId)) return NextResponse.json({ error: "Invalid media id" }, { status: 400 });
    const sql = requireDatabase();
    const existing = await sql`SELECT id FROM likes WHERE media_id=${mediaId} AND user_id=${userId} LIMIT 1`;
    if (existing.length) {
      await sql`DELETE FROM likes WHERE media_id=${mediaId} AND user_id=${userId}`;
    } else {
      await sql`INSERT INTO likes(media_id,user_id) SELECT id,${userId} FROM media WHERE id=${mediaId} AND status='published' ON CONFLICT DO NOTHING`;
    }
    const rows = await sql`SELECT media_id,user_id FROM likes WHERE media_id IS NOT NULL`;
    const counts: Record<string, number> = {};
    const liked: Record<string, boolean> = {};
    for (const row of rows) {
      const id = String(row.media_id);
      counts[id] = (counts[id] || 0) + 1;
      if (row.user_id === userId) liked[id] = true;
    }
    return NextResponse.json({ counts, liked });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unable to update like" }, { status: 503 });
  }
}
