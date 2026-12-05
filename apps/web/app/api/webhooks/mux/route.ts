import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { requireDatabase } from "../../../../lib/db";

function validSignature(raw: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((part) => part.split("=", 2)));
  if (!parts.t || !parts.v1 || Math.abs(Date.now()/1000 - Number(parts.t)) > 300) return false;
  const expected = createHmac("sha256", secret).update(parts.t + "." + raw).digest("hex");
  const a = Buffer.from(expected, "hex"); const b = Buffer.from(parts.v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function POST(request: Request) {
  const secret = process.env.MUX_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Mux webhook secret is not configured" }, { status: 503 });
  const raw = await request.text();
  const signature = request.headers.get("mux-signature") || "";
  if (!validSignature(raw, signature, secret)) return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  try {
    const event = JSON.parse(raw);
    const data = event.data || {};
    const sql = requireDatabase();
    if (event.type === "video.live_stream.active") {
      await sql`UPDATE live_streams SET status='live',started_at=COALESCE(started_at,now()),playback_id=COALESCE(${data.playback_ids?.[0]?.id || null},playback_id) WHERE mux_live_stream_id=${data.id}`;
    } else if (event.type === "video.live_stream.idle" || event.type === "video.live_stream.disabled") {
      await sql`UPDATE live_streams SET status='ended',ended_at=now() WHERE mux_live_stream_id=${data.id}`;
    } else if (event.type === "video.asset.ready") {
      const playbackId = data.playback_ids?.[0]?.id;
      if (playbackId && data.passthrough) await sql`UPDATE media SET playback_id=${playbackId},status='published',published_at=COALESCE(published_at,now()) WHERE id::text=${data.passthrough}`;
    }
    return NextResponse.json({ received: true });
  } catch { return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 }); }
}
