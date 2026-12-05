import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const userId = await getAdminUserId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body, request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let payload: { mediaId?: string } = {};
        try { payload = JSON.parse(clientPayload || "{}"); } catch { throw new Error("Invalid upload metadata"); }
        const mediaId = String(payload.mediaId || "");
        if (!/^[0-9a-f-]{36}$/i.test(mediaId)) throw new Error("A valid media draft is required");
        const sql = requireDatabase();
        const rows = await sql`SELECT id FROM media WHERE id=${mediaId} AND created_by=${userId} AND status='draft' AND storage_provider='vercel_blob' LIMIT 1`;
        if (!rows.length) throw new Error("Media draft not found or not owned by this administrator");
        return { allowedContentTypes: ["video/*", "audio/*"], maximumSizeInBytes: 5 * 1024 * 1024 * 1024, addRandomSuffix: true, tokenPayload: JSON.stringify({ mediaId, userId }) };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const payload = JSON.parse(tokenPayload || "{}") as { mediaId?: string; userId?: string };
        if (!payload.mediaId || payload.userId !== userId) throw new Error("Upload ownership could not be verified");
        const sql = requireDatabase();
        await sql`UPDATE media SET storage_key=${blob.pathname}, storage_url=${blob.url}, storage_provider='vercel_blob' WHERE id=${payload.mediaId} AND created_by=${userId} AND status='draft'`;
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload authorization failed" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const userId = await getAdminUserId();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const mediaId = String(body.media_id || "");
    const action = String(body.action || "");
    if (!/^[0-9a-f-]{36}$/i.test(mediaId) || !["publish", "archive"].includes(action)) return NextResponse.json({ error: "Valid media_id and action are required" }, { status: 400 });
    const sql = requireDatabase();
    if (action === "publish") {
      const rows = await sql`UPDATE media SET status='published',published_at=now() WHERE id=${mediaId} AND created_by=${userId} AND status='draft' AND storage_provider='vercel_blob' AND storage_url IS NOT NULL RETURNING id,title,status,storage_url`;
      if (!rows.length) return NextResponse.json({ error: "Upload is not complete yet, or the media draft was not found." }, { status: 409 });
      return NextResponse.json({ item: rows[0] });
    }
    const rows = await sql`UPDATE media SET status='archived' WHERE id=${mediaId} AND created_by=${userId} RETURNING id,title,status`;
    if (!rows.length) return NextResponse.json({ error: "Media not found" }, { status: 404 });
    return NextResponse.json({ item: rows[0] });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update media" }, { status: 503 });
  }
}