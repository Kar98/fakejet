import "server-only";
import { getCountry } from "./db";
import { benefitsFor } from "./benefits";
import { DEFAULT_EXCESS, INBOUND_DESTINATION, promoDiscount, EXCESS_OPTIONS, priceTable, type PricingInput } from "./pricing";
import type { Country, PlanCode, QuoteRecord, QuoteResponse, QuoteSummary } from "./types";

export function pricingInputFor(q: QuoteRecord): PricingInput {
  return {
    tripType: q.trip_type,
    startDate: q.start_date,
    endDate: q.end_date,
    age: q.traveller_age,
    destinationRegion: getCountry(q.destination_code)?.region ?? null,
    annualRegion: q.region,
    maxTripDays: q.max_trip_days,
    promoCode: q.promo_code,
  };
}

/** Inbound always shows the fixed "Australia inbound" destination, including quotes saved before it existed. */
function destinationFor(q: QuoteRecord): Country | null {
  if (q.trip_type === "inbound") {
    return { code: "AU", region: "pacific", ...getCountry("AU"), name: INBOUND_DESTINATION };
  }
  return getCountry(q.destination_code);
}

function discountPercent(code: string | null): number | null {
  const rate = promoDiscount(code);
  return rate === null ? null : Math.round(rate * 100);
}

export function toQuoteResponse(q: QuoteRecord): QuoteResponse {
  return {
    id: q.id,
    tripType: q.trip_type,
    destination: destinationFor(q),
    maxTripDays: q.max_trip_days,
    startDate: q.start_date,
    endDate: q.end_date,
    age: q.traveller_age,
    promoCode: q.promo_code ?? null,
    promoDiscountPercent: discountPercent(q.promo_code),
    status: q.status,
    saved:
      q.status === "saved"
        ? {
            planCode: q.plan_code as PlanCode,
            excess: q.excess ?? DEFAULT_EXCESS,
            totalPriceCents: q.total_price_cents ?? 0,
            reference: q.reference ?? "",
            firstName: q.first_name ?? "",
            lastName: q.last_name ?? "",
            email: q.email ?? "",
          }
        : null,
    excessOptions: EXCESS_OPTIONS,
    defaultExcess: DEFAULT_EXCESS,
    plans: priceTable(pricingInputFor(q)),
    benefits: benefitsFor(q.trip_type),
  };
}

/** The short form of a quote shown in a user's list of quotes. */
export function toQuoteSummary(q: QuoteRecord): QuoteSummary {
  return {
    id: q.id,
    tripType: q.trip_type,
    destination: destinationFor(q)?.name ?? null,
    startDate: q.start_date,
    endDate: q.end_date,
    status: q.status,
    reference: q.reference,
    planCode: q.plan_code,
    excess: q.excess,
    totalPriceCents: q.total_price_cents,
    createdAt: q.created_at,
    savedAt: q.saved_at,
  };
}
