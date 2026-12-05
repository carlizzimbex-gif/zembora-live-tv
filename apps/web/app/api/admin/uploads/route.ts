import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { requireDatabase } from "../../../../lib/db";

const admin = async () => {
  const { userId } = await auth();
  return userId && process.env.ADMIN_CLERK_USER_ID === userId ? userId : null;
};
const storage = () => {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!account || !accessKeyId || !secretAccessKey || !bucket) throw new Error("Cloudflare R2 is not configured. Add the R2 account, bucket and access credentials in Vercel.");
  return { bucket, client: new S3Client({ region: "auto", endpoint: `https://${account}.r2.cloudflarestorage.com`, credentials: { accessKeyId, secretAccessKey } }) };
};

export async function POST(request: Request) {
  const userId = await admin();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const fileName = String(body.fileName || "").trim();
    const contentType = String(body.contentType || "application/octet-stream");
    const size = Number(body.size || 0);
    const mediaType = String(body.media_type || "other");
    if (!title || !fileName || !Number.isSafeInteger(size) || size < 1 || size > 5 * 1024 * 1024 * 1024) return NextResponse.json({ error: "Provide a title and a file up to 5 GB per upload." }, { status: 400 });
    if (!(contentType.startsWith("video/") || contentType.startsWith("audio/"))) return NextResponse.json({ error: "Only video and audio files are supported." }, { status: 400 });
    if (!["movie", "episode", "music", "clip", "recording", "other"].includes(mediaType)) return NextResponse.json({ error: "Invalid media type" }, { status: 400 });
    const { bucket, client } = storage();
    const key = `library/${new Date().toISOString().slice(0,10)}/${randomUUID()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120)}`;
    const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType, ContentLength: size });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 900 });
    const sql = requireDatabase();
    const rows = await sql`INSERT INTO media(title,description,media_type,status,storage_key,storage_provider,file_size_bytes,created_by) VALUES(${title.slice(0,200)},${String(body.description||"").slice(0,5000)},${mediaType},'draft',${key},'r2',${size},${userId}) RETURNING id,title,status`;
    return NextResponse.json({ item: rows[0], uploadUrl, method: "PUT", expiresIn: 900 }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to prepare upload" }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  const userId = await admin();
  if (!userId) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const body = await request.json();
    const mediaId = String(body.media_id || "");
    const action = String(body.action || "");
    if (!/^[0-9a-f-]{36}$/i.test(mediaId) || !["publish", "archive"].includes(action)) return NextResponse.json({ error: "Valid media_id and action are required" }, { status: 400 });
    const sql = requireDatabase();
    if (action === "publish") {
      const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, "");
      if (!baseUrl) return NextResponse.json({ error: "Set R2_PUBLIC_BASE_URL to a public Cloudflare R2 custom domain before publishing." }, { status: 503 });
      const { bucket, client } = storage();
      const draft = await sql`SELECT storage_key FROM media WHERE id=${mediaId} AND created_by=${userId} AND status='draft' AND storage_provider='r2' LIMIT 1`;
      if (!draft.length) return NextResponse.json({ error: "Media draft not found." }, { status: 404 });
      await client.send(new HeadObjectCommand({ Bucket: bucket, Key: String(draft[0].storage_key) }));
      const rows = await sql`UPDATE media SET status='published',published_at=now(),storage_url=${baseUrl + "/" + String(draft[0].storage_key)} WHERE id=${mediaId} AND created_by=${userId} AND status='draft' RETURNING id,title,status,storage_url`;
      if (!rows.length) return NextResponse.json({ error: "Draft not found." }, { status: 404 });
      return NextResponse.json({ item: rows[0] });
    }
    const rows = await sql`UPDATE media SET status='archived' WHERE id=${mediaId} AND created_by=${userId} RETURNING id,title,status`;
    if (!rows.length) return NextResponse.json({ error: "Media not found" }, { status: 404 });
    return NextResponse.json({ item: rows[0] });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update media" }, { status: 503 }); }
}
