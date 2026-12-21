/**
 * Where to go after logging in or registering, from the `?next=` query value.
 * Only paths on this site are allowed, so a crafted link can't send people to another site.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
