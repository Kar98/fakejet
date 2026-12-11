import type { NextRequest } from "next/server";
import { searchCountries } from "@/lib/db";

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = params.get("q") ?? "";
  const exclude = (params.get("exclude") ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  return Response.json(searchCountries(q, exclude));
}
