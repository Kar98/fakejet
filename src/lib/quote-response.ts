import "server-only";
import { getCountry } from "./db";
import { benefitsFor } from "./benefits";
import { DEFAULT_EXCESS, INBOUND_DESTINATION, promoDiscount, EXCESS_OPTIONS, priceTable, type PricingInput } from "./pricing";
import type { Country, PlanCode, QuoteRecord, QuoteResponse, QuoteSummary } from "./types";

function agesFor(q: QuoteRecord): number[] {
  return q.traveller_ages ? (JSON.parse(q.traveller_ages) as number[]) : [q.traveller_age];
}

export function pricingInputFor(q: QuoteRecord): PricingInput {
  return {
    tripType: q.trip_type,
    startDate: q.start_date,
    endDate: q.end_date,
    ages: agesFor(q),
    destination: getCountry(q.destination),
    maxTripDays: q.max_trip_days,
    promoCode: q.promo_code,
  };
}

/** The destination to show. Inbound shows "Australia inbound" but is priced as Australia, so don't price with this. */
function displayDestination(q: QuoteRecord): Country | null {
  const country = getCountry(q.destination);
  return country && q.trip_type === "inbound" ? { ...country, name: INBOUND_DESTINATION } : country;
}

function discountPercent(code: string | null): number | null {
  const rate = promoDiscount(code);
  return rate === null ? null : Math.round(rate * 100);
}

export function toQuoteResponse(q: QuoteRecord): QuoteResponse {
  return {
    id: q.id,
    tripType: q.trip_type,
    destination: displayDestination(q),
    maxTripDays: q.max_trip_days,
    startDate: q.start_date,
    endDate: q.end_date,
    ages: agesFor(q),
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
    destination: displayDestination(q)?.name ?? null,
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
