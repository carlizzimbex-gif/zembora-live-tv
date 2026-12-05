import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const rows = await sql`SELECT
      (SELECT count(*)::int FROM app_users) AS users_total,
      (SELECT count(*)::int FROM app_users WHERE status='active') AS users_active,
      (SELECT count(*)::int FROM app_users WHERE status='suspended') AS users_suspended,
      (SELECT count(*)::int FROM media WHERE status='published') AS media_published,
      (SELECT count(*)::int FROM media) AS media_total,
      (SELECT count(*)::int FROM live_streams) AS live_total,
      (SELECT count(*)::int FROM live_streams WHERE status='live') AS live_now,
      (SELECT count(*)::int FROM programs WHERE status='published') AS programs_published,
      (SELECT count(*)::int FROM comments) AS comments_total,
      (SELECT count(*)::int FROM comments WHERE moderation_status='hidden') AS comments_hidden,
      (SELECT count(*)::int FROM likes) AS likes_total,
      (SELECT count(*)::int FROM promotion_requests WHERE status='pending') AS promotions_pending`;
    return NextResponse.json({ metrics: rows[0] || {} });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load analytics" }, { status: 503 }); }
}