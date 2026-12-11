import { getCountry, insertQuote, type NewQuote } from "@/lib/db";
import { readJson, validationError } from "@/lib/api";
import { validateQuote } from "@/lib/validation";
import { normalisePromoCode } from "@/lib/pricing";
import type { QuoteInput } from "@/lib/types";

/** Adds 12 months minus one day to a YYYY-MM-DD date. */
function oneYearCoverEnd(start: string): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  const input = await readJson<QuoteInput>(request);
  if (!input) return validationError({ form: "Request body must be JSON" });

  // Australia is never a valid destination you can choose; Inbound sets it itself.
  const known = (code: string) => code.toUpperCase() !== "AU" && getCountry(code.toUpperCase()) !== null;
  const errors = validateQuote(input, known);
  if (Object.keys(errors).length > 0) return validationError(errors);

  const age = Number(input.age);
  const promoCode = input.promoCode ? normalisePromoCode(String(input.promoCode)) || null : null;
  let quote: NewQuote;
  switch (input.tripType) {
    case "single":
      quote = {
        trip_type: "single",
        destination_code: String(input.destinationCode).toUpperCase(),
        residence_code: null,
        region: null,
        max_trip_days: null,
        start_date: String(input.departDate),
        end_date: String(input.returnDate),
        traveller_age: age,
        promo_code: promoCode,
      };
      break;
    case "annual":
      quote = {
        trip_type: "annual",
        destination_code: String(input.destinationCode).toUpperCase(),
        residence_code: null,
        region: null,
        max_trip_days: Number(input.maxTripDays),
        start_date: String(input.departDate),
        end_date: oneYearCoverEnd(String(input.departDate)),
        traveller_age: age,
        promo_code: promoCode,
      };
      break;
    default:
      quote = {
        trip_type: "inbound",
        destination_code: "AU",
        residence_code: null,
        region: null,
        max_trip_days: null,
        start_date: String(input.departDate),
        end_date: String(input.returnDate),
        traveller_age: age,
        promo_code: promoCode,
      };
  }

  return Response.json({ id: insertQuote(quote) }, { status: 201 });
}
