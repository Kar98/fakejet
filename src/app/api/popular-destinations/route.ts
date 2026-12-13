import { connection } from "next/server";
import { getPopularDestinations } from "@/lib/db";

export async function GET() {
  // The list lives in the database and can change, so never prerender it at build time.
  await connection();
  return Response.json(getPopularDestinations());
}
