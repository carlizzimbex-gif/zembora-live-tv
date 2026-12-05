import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { requireDatabase } from "../../../lib/db";
export async function GET() {
 const {userId}=await auth();if(!userId)return NextResponse.json({error:"Sign in required"},{status:401});
 try {const sql=requireDatabase();const items=await sql`SELECT p.id,p.title,p.description,p.starts_at,p.ends_at,p.status,m.title AS media_title FROM programs p LEFT JOIN media m ON m.id=p.media_id WHERE p.status='published' AND COALESCE(p.ends_at,p.starts_at)>=now() ORDER BY p.starts_at ASC LIMIT 50`;return NextResponse.json({items});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Unable to load schedule"},{status:503});}
}
