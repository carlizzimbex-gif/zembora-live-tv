import { getAdminUserId } from "../../../../../lib/auth";
import { requireDatabase } from "../../../../../lib/db";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export async function POST(request: Request) {
  const userId = await getAdminUserId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const fileName = String(body.fileName || "").trim();
    const contentType = String(body.contentType || "");
    const size = Number(body.size || 0);
    const mediaType = String(body.media_type || "other");
    if (!title || !fileName || !Number.isSafeInteger(size) || size < 1 || size > 5 * 1024 * 1024 * 1024) {
      return NextResponse.json({ error: "Provide a title and a file up to 5 GB." }, { status: 400 });
    }
    if (!(contentType.startsWith("video/") || contentType.startsWith("audio/"))) {
      return NextResponse.json({ error: "Only video and audio files are supported." }, { status: 400 });
    }
    if (!["movie", "episode", "music", "clip", "recording", "other"].includes(mediaType)) {
      return NextResponse.json({ error: "Invalid media type" }, { status: 400 });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "Vercel Blob is not connected to this deployment." }, { status: 503 });
    const sql = requireDatabase();
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
    const rows = await sql`INSERT INTO media(title,description,media_type,status,storage_key,storage_provider,file_size_bytes,created_by) VALUES(${title.slice(0,200)},${String(body.description || "").slice(0,5000)},${mediaType},'draft',${"pending/" + randomUUID() + "-" + safeName},'vercel_blob',${size},${userId}) RETURNING id,title,status`;
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create media draft" }, { status: 503 });
  }
}