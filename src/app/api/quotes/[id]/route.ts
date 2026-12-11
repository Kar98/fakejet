import { getQuote } from "@/lib/db";
import { notFound } from "@/lib/api";
import { toQuoteResponse } from "@/lib/quote-response";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) return notFound();
  return Response.json(toQuoteResponse(quote));
}
