import { getAdminUserId } from "../../../../lib/auth";
import { requireDatabase } from "../../../../lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  try {
    const sql = requireDatabase();
    const items = await sql`SELECT id,title,media_type,status,storage_provider,storage_url,file_size_bytes,created_at FROM media ORDER BY created_at DESC LIMIT 500`;
    return NextResponse.json({ items });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load storage inventory" }, { status: 503 }); }
}