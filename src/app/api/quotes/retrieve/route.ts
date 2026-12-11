import { findSavedQuote } from "@/lib/db";
import { notFound, readJson, validationError } from "@/lib/api";
import type { FieldErrors } from "@/lib/types";

export async function POST(request: Request) {
  const input = await readJson<{ reference?: string; email?: string }>(request);
  const errors: FieldErrors = {};
  if (!input?.reference?.trim()) errors["retrieve-reference"] = "Please enter your quote reference";
  if (!input?.email?.trim()) errors["retrieve-email"] = "Please enter your email";
  if (Object.keys(errors).length > 0) return validationError(errors);

  const quote = findSavedQuote(input!.reference!, input!.email!);
  if (!quote) return notFound("We couldn't find a saved quote with that reference and email");
  return Response.json({ id: quote.id });
}
