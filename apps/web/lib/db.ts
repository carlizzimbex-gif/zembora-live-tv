import { neon } from "@neondatabase/serverless";
const connectionString = process.env.DATABASE_URL;
export const db = connectionString ? neon(connectionString) : null;
export function requireDatabase() {
  if (!db) throw new Error("DATABASE_URL is not configured. Connect Neon before using persistent content features.");
  return db;
}
