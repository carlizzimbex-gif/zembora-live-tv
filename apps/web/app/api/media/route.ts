import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";
export async function GET() {
  try { const sql = requireDatabase(); const items = await sql`SELECT id,title,description,thumbnail_url,playback_id,storage_url,media_type,published_at FROM media WHERE status='published' ORDER BY published_at DESC NULLS LAST LIMIT 100`; return NextResponse.json({items}); }
  catch (e) { return NextResponse.json({error:e instanceof Error?e.message:"Database unavailable"},{status:503}); }
}
export async function POST(request: Request) {
  const {userId}=await auth();
  if (!userId || !process.env.ADMIN_CLERK_USER_ID || userId!==process.env.ADMIN_CLERK_USER_ID) return NextResponse.json({error:"Administrator access required"},{status:403});
  try { const body=await request.json(); if(!body.title || !body.media_type) return NextResponse.json({error:"title and media_type are required"},{status:400}); const sql=requireDatabase(); const rows=await sql`INSERT INTO media(title,description,media_type,status,created_by) VALUES(${String(body.title).slice(0,200)},${String(body.description||"").slice(0,5000)},${body.media_type},'draft',${userId}) RETURNING id,title,status`; return NextResponse.json({item:rows[0]},{status:201}); }
  catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Unable to create media"},{status:503}); }
}
