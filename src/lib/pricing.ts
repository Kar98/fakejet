/**
 * Quote pricing: a base rate, plus the destination's tier increase, less any country discount, then the plan,
 * age, excess and promo code adjustments.
 * Shared by the server (API) and the client (plan-options page).
 */
import type { CountryName } from "./countries";
import { COUNTRY_DISCOUNTS } from "./country-discounts";
import type { AnnualRegion, Country, CountryRegion, PlanCode, TripType } from "./types";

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

/** Comprehensive rate (AUD) per person per day, for Single Trip and Inbound. */
const BASE_DAILY_RATE = 10;

/** Comprehensive flat annual price (AUD), for Annual Multitrip. */
const BASE_ANNUAL_PRICE = 350;

type Tier = 1 | 2 | 3 | 4;

/** Percentage added to the base rate for each destination tier. */
const TIER_INCREASE: Record<Tier, number> = { 1: 0, 2: 20, 3: 40, 4: 60 };

/** Tier 1 destinations by country name, whatever their region. The cruises are priced like Australia. */
const TIER_1_COUNTRIES: string[] = [
  "Australia",
  "United Kingdom",
  "United States",
  "Canada",
  "New Zealand",
  "Australia - Domestic Cruise",
  "South West Pacific Cruise",
] satisfies CountryName[];

/** Tier of every other destination, by region. */
const TIER_FOR_REGION: Record<CountryRegion, Tier> = {
  asia: 2,
  europe: 3,
  pacific: 4,
  americas: 4,
  africa_middle_east: 4,
};

/** Tier for legacy annual quotes, which have a region instead of a destination. */
const TIER_FOR_ANNUAL_REGION: Record<AnnualRegion, Tier> = {
  pacific_asia: 2,
  worldwide_ex_americas: 3,
  worldwide: 4,
};

const ANNUAL_MAX_DAYS_FACTOR: Record<number, number> = {
  15: 0.85,
  30: 1.0,
  45: 1.15,
  60: 1.3,
};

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
  /** The actual country, not a display label such as "England" or "Australia inbound". */
  destination?: Country | null;
  /** Only for legacy annual quotes saved with a region instead of a destination. */
  annualRegion?: AnnualRegion | null;
  maxTripDays?: number | null;
  promoCode?: string | null;
}

function tierFor({ destination, annualRegion }: PricingInput): Tier {
  if (destination) return TIER_1_COUNTRIES.includes(destination.name) ? 1 : TIER_FOR_REGION[destination.region];
  return annualRegion ? TIER_FOR_ANNUAL_REGION[annualRegion] : 4;
}

/** Percentage off for a destination. */
function countryDiscount(destination: PricingInput["destination"]): number {
  const discounts: Record<string, number | undefined> = COUNTRY_DISCOUNTS;
  return (destination && discounts[destination.name]) ?? 0;
}

/** Applies the destination's tier increase, then its country discount. */
function destinationMultiplier(input: PricingInput): number {
  const discount = countryDiscount(input.destination);
  return (1 + TIER_INCREASE[tierFor(input)] / 100) * (1 - discount / 100);
}

/** Comprehensive price in dollars, before destination, plan, age and excess adjustments. */
function basePrice(input: PricingInput): number {
  if (input.tripType === "annual") {
    return BASE_ANNUAL_PRICE * (ANNUAL_MAX_DAYS_FACTOR[input.maxTripDays ?? 30] ?? 1);
  }
  return BASE_DAILY_RATE * tripDays(input.startDate, input.endDate);
}

/** Final price in cents, after any promo code discount. */
export function priceCents(input: PricingInput, plan: PlanCode, excess: number): number {
  const dollars =
    basePrice(input) *
    destinationMultiplier(input) *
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
