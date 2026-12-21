import { getQuote, saveQuote } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notFound, readJson, validationError } from "@/lib/api";
import { EXCESS_OPTIONS, PLANS_BY_TRIP_TYPE, priceCents } from "@/lib/pricing";
import { pricingInputFor } from "@/lib/quote-response";
import { validateSave, type SaveInput } from "@/lib/validation";
import type { PlanCode } from "@/lib/types";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) return notFound();

  // Saving twice returns the existing reference.
  if (quote.status === "saved") return Response.json({ reference: quote.reference });

  const input = await readJson<SaveInput>(request);
  if (!input) return validationError({ form: "Request body must be JSON" });

  const errors = validateSave(input);
  const plan = input.planCode as PlanCode;
  const excess = Number(input.excess);
  if (!errors.plan && !PLANS_BY_TRIP_TYPE[quote.trip_type].includes(plan)) errors.plan = "Please select a plan";
  if (!errors.excess && !EXCESS_OPTIONS.includes(excess)) errors.excess = "Please select an excess";
  if (Object.keys(errors).length > 0) return validationError(errors);

  // Price is always recomputed on the server.
  const user = await getCurrentUser();
  const reference = saveQuote(
    id,
    {
      planCode: plan,
      excess,
      totalPriceCents: priceCents(pricingInputFor(quote), plan, excess),
      firstName: String(input.firstName).trim(),
      lastName: String(input.lastName).trim(),
      email: String(input.email).trim(),
    },
    user?.id ?? null,
  );
  return Response.json({ reference });
}
