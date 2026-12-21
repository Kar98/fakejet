import { getCurrentUser } from "@/lib/auth";

/** The logged-in user, or `{ user: null }`. Not a 401, so checking from a logged-out page isn't a failed request. */
export async function GET() {
  return Response.json({ user: await getCurrentUser() });
}
