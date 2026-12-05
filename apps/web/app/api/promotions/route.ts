import { currentUser } from "@clerk/nextjs/server";
import { getUserId } from "../../../lib/auth";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";
export async function POST(request: Request) {
  const userId=await getUserId(); if(!userId) return NextResponse.json({error:"Sign in is required"},{status:401});
  try { const body=await request.json(); const name=String(body.name||"").trim(); const description=String(body.description||"").trim(); if(!name||!description) return NextResponse.json({error:"Name and description are required"},{status:400}); const user=await currentUser(); const sql=requireDatabase(); const rows=await sql`INSERT INTO promotion_requests(user_id,contact_name,contact_email,contact_phone,promotion_type,description,content_url) VALUES(${userId},${name.slice(0,160)},${String(body.email||user?.primaryEmailAddress?.emailAddress||"").slice(0,254)},${String(body.phone||"").slice(0,40)},${String(body.type||"Other").slice(0,40)},${description.slice(0,5000)},${body.url?String(body.url).slice(0,2000):null}) RETURNING id,status,created_at`; return NextResponse.json({request:rows[0]},{status:201}); }
  catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Unable to send request"},{status:503}); }
}
