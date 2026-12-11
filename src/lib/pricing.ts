/**
 * Placeholder pricing. Every number here is a rough guess, so edit freely.
 * Shared by the server (API) and the client (plan-options page).
 */
import type { AnnualRegion, CountryRegion, PlanCode, TripType } from "./types";

export const PLAN_NAMES: Record<PlanCode, string> = {
  comprehensive: "Comprehensive",
  essentials: "Essentials",
  basic: "Basic",
};

/** Plans offered per trip type, in display order. */
export const PLANS_BY_TRIP_TYPE: Record<TripType, PlanCode[]> = {
  single: ["comprehensive", "essentials", "basic"],
  annual: ["comprehensive", "essentials", "basic"],
  inbound: ["comprehensive", "essentials"],
};

/** The fixed Destination shown for Inbound quotes, which always cover a trip to Australia. */
export const INBOUND_DESTINATION = "Australia inbound";

/** Excess options in AUD dollars. */
export const EXCESS_OPTIONS = [0, 100, 200, 250, 500];
export const DEFAULT_EXCESS = 200;

export const MAX_TRIP_DAYS_OPTIONS = [15, 30, 45, 60];

/** Comprehensive daily rate (AUD) for a single trip, by destination region. */
const SINGLE_DAILY_RATE: Record<CountryRegion, number> = {
  pacific: 4.5,
  asia: 6.0,
  europe: 7.0,
  africa_middle_east: 7.5,
  americas: 9.5,
};
const SINGLE_MINIMUM = 25;

/** Annual Multitrip pricing tier for each destination region. */
const ANNUAL_REGION_FOR: Record<CountryRegion, AnnualRegion> = {
  pacific: "pacific_asia",
  asia: "pacific_asia",
  europe: "worldwide_ex_americas",
  africa_middle_east: "worldwide_ex_americas",
  americas: "worldwide",
};

/** Comprehensive flat annual price (AUD), by annual pricing tier. */
const ANNUAL_BASE: Record<AnnualRegion, number> = {
  pacific_asia: 350,
  worldwide_ex_americas: 480,
  worldwide: 620,
};
const ANNUAL_MAX_DAYS_FACTOR: Record<number, number> = {
  15: 0.85,
  30: 1.0,
  45: 1.15,
  60: 1.3,
};

const INBOUND_DAILY_RATE = 3.2;

const PLAN_MULTIPLIER: Record<PlanCode, number> = {
  comprehensive: 1.0,
  essentials: 0.75,
  basic: 0.55,
};

const EXCESS_MULTIPLIER: Record<number, number> = {
  0: 1.25,
  100: 1.1,
  200: 1.0,
  250: 0.95,
  500: 0.85,
};

export function ageLoading(age: number): number {
  if (age < 18) return 0.5;
  if (age < 50) return 1.0;
  if (age < 65) return 1.3;
  if (age < 75) return 1.8;
  return 2.6;
}

/** Inclusive number of days between two YYYY-MM-DD dates. */
export function tripDays(start: string, end: string): number {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

export interface PricingInput {
  tripType: TripType;
  startDate: string;
  endDate: string;
  age: number;
  destinationRegion?: CountryRegion | null;
  /** Only for legacy annual quotes saved with a region instead of a destination. */
  annualRegion?: AnnualRegion | null;
  maxTripDays?: number | null;
  promoCode?: string | null;
}

/** Comprehensive price in dollars, before plan, age and excess adjustments. */
function basePrice(input: PricingInput): number {
  switch (input.tripType) {
    case "single": {
      const rate = SINGLE_DAILY_RATE[input.destinationRegion ?? "americas"];
      return Math.max(SINGLE_MINIMUM, rate * tripDays(input.startDate, input.endDate));
    }
    case "annual": {
      const tier =
        input.annualRegion ?? (input.destinationRegion ? ANNUAL_REGION_FOR[input.destinationRegion] : "worldwide");
      const base = ANNUAL_BASE[tier];
      return base * (ANNUAL_MAX_DAYS_FACTOR[input.maxTripDays ?? 30] ?? 1);
    }
    case "inbound":
      return INBOUND_DAILY_RATE * tripDays(input.startDate, input.endDate);
  }
}

/** Final price in cents, after any promo code discount. */
export function priceCents(input: PricingInput, plan: PlanCode, excess: number): number {
  const dollars =
    basePrice(input) *
    PLAN_MULTIPLIER[plan] *
    ageLoading(input.age) *
    (EXCESS_MULTIPLIER[excess] ?? 1) *
    (1 - (promoDiscount(input.promoCode) ?? 0));
  return Math.round(dollars * 100);
}

/** Prices for every plan offered for this trip type, keyed by excess. */
export function priceTable(input: PricingInput) {
  return PLANS_BY_TRIP_TYPE[input.tripType].map((code) => ({
    code,
    name: PLAN_NAMES[code],
    prices: Object.fromEntries(EXCESS_OPTIONS.map((e) => [String(e), priceCents(input, code, e)])),
  }));
}

/**
 * Valid promo codes and the share of the final price they take off (0.1 = 10% off).
 * Codes are matched case-insensitively, so keep the keys upper case. Add more here, e.g. SAVE5: 0.05.
 */
export const PROMO_CODES: Record<string, number> = {
  WEBJET: 0.1,
};

/** "webjet " → "WEBJET" */
export function normalisePromoCode(code: string): string {
  return code.trim().toUpperCase();
}

/** The discount rate for a promo code, or null if it isn't a valid code. */
export function promoDiscount(code: string | null | undefined): number | null {
  if (!code) return null;
  return PROMO_CODES[normalisePromoCode(code)] ?? null;
}

const AUD = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** 123456 → "$1,234.56" */
export function formatCents(cents: number): string {
  return AUD.format(cents / 100);
}

/** "2027-03-05" → "05/03/2027" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
