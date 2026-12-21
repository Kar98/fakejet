import { endSession } from "@/lib/auth";

/** Logs out. Succeeds even when no one is logged in. */
export async function POST() {
  await endSession();
  return new Response(null, { status: 204 });
}
