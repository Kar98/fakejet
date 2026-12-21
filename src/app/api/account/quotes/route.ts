import { listQuotesForUser } from "@/lib/db";
import { unauthorized } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { toQuoteSummary } from "@/lib/quote-response";

/** The logged-in user's quotes, newest first. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return Response.json({ quotes: listQuotesForUser(user.id).map(toQuoteSummary) });
}
