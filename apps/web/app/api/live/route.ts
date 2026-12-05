import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";
export async function GET() {
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT id,title,description,playback_id,started_at FROM live_streams WHERE status='live' AND playback_id IS NOT NULL ORDER BY started_at DESC LIMIT 10`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Live channel unavailable" }, { status: 503 }); }
}
