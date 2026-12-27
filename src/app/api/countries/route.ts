import type { NextRequest } from "next/server";
import { listCountries, searchCountries } from "@/lib/db";

/** `?q=` searches (up to 8 matches); `?all=1` returns every country, sorted by name. `exclude=` is a comma-separated list of names to leave out. */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get("q") ?? "";
  const exclude = (params.get("exclude") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (params.get("all") === "1") return Response.json(listCountries(exclude));
  return Response.json(searchCountries(q, exclude));
}
