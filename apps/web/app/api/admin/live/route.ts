import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../../lib/db";

async function adminId() {
  const { userId } = await auth();
  return userId && process.env.ADMIN_CLERK_USER_ID === userId ? userId : null;
}
function muxAuth() {
  const tokenId = process.env.MUX_TOKEN_ID;
  const tokenSecret = process.env.MUX_TOKEN_SECRET;
  if (!tokenId || !tokenSecret) throw new Error("Mux is not configured. Add MUX_TOKEN_ID and MUX_TOKEN_SECRET in Vercel.");
  return "Basic " + Buffer.from(tokenId + ":" + tokenSecret).toString("base64");
}
export async function GET() {
  const userId = await adminId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT id,title,description,status,mux_live_stream_id,playback_id,started_at,ended_at,created_at FROM live_streams ORDER BY created_at DESC LIMIT 50`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load broadcasts" }, { status: 503 }); }
}
export async function POST(request: Request) {
  const userId = await adminId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    if (!title) return NextResponse.json({ error: "Broadcast title is required" }, { status: 400 });
    const response = await fetch("https://api.mux.com/video/v1/live-streams", {
      method: "POST",
      headers: { Authorization: muxAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({ playback_policy: ["public"], new_asset_settings: { playback_policy: ["public"] }, reconnect_window: 60, latency_mode: "low", passthrough: "zembora-live", test: false })
    });
    const result = await response.json();
    if (!response.ok) return NextResponse.json({ error: result?.error?.messages?.join("; ") || "Mux could not create the live stream" }, { status: 502 });
    const stream = result.data;
    const sql = requireDatabase();
    const rows = await sql`INSERT INTO live_streams(title,description,status,mux_live_stream_id,playback_id,created_by) VALUES(${title.slice(0,200)},${String(body.description||"").slice(0,3000)},'scheduled',${stream.id},${stream.playback_ids?.[0]?.id || null},${userId}) RETURNING id,title,status,mux_live_stream_id,playback_id`;
    return NextResponse.json({ item: rows[0], streamKey: stream.stream_key, rtmpUrl: "rtmp://global-live.mux.com:5222/app" }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to start broadcast" }, { status: 503 }); }
}
