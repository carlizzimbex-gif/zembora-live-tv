import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../../lib/db";

async function adminId() {
  const { userId } = await auth();
  return userId && process.env.ADMIN_CLERK_USER_ID === userId ? userId : null;
}

export async function POST(request: Request) {
  const userId = await adminId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const mediaId = body.media_id ? String(body.media_id) : null;
    const startsAt = new Date(body.starts_at);
    const endsAt = body.ends_at ? new Date(body.ends_at) : null;
    if (!title || !body.starts_at || Number.isNaN(startsAt.getTime()) || (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt))) {
      return NextResponse.json({ error: "Provide a title, valid start time and an end time later than the start." }, { status: 400 });
    }
    const sql = requireDatabase();
    if (mediaId) {
      const media = await sql`SELECT id FROM media WHERE id=${mediaId} AND status='published' LIMIT 1`;
      if (!media.length) return NextResponse.json({ error: "Choose a published media item." }, { status: 400 });
    }
    const rows = await sql`INSERT INTO programs(title,description,media_id,starts_at,ends_at,status,created_by) VALUES(${title.slice(0,200)},${description.slice(0,3000)},${mediaId},${startsAt.toISOString()},${endsAt ? endsAt.toISOString() : null},'published',${userId}) RETURNING id,title,starts_at,ends_at,status`;
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create programme" }, { status: 503 });
  }
}
