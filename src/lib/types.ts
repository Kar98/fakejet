export type TripType = "single" | "annual" | "inbound";

export type CountryRegion =
  | "pacific"
  | "asia"
  | "europe"
  | "americas"
  | "africa_middle_east";

export type PlanCode = "comprehensive" | "essentials" | "basic";

export interface Country {
  /** Identifies the country, e.g. "Argentina". */
  name: string;
  region: CountryRegion;
}

/** One group (region column) of GET /api/popular-destinations. */
export interface PopularDestinationGroup {
  name: string;
  destinations: {
    /** Text shown in the list and put in the Destination field, e.g. "England". */
    label: string;
    /** The country the quote is for, e.g. United Kingdom for "England". */
    country: Country;
  }[];
}

/** Body of POST /api/quotes. Values arrive as strings or numbers from the form. */
export interface QuoteInput {
  tripType?: string;
  /** Country name, spelled as in GET /api/countries. */
  destination?: string;
  departDate?: string;
  returnDate?: string;
  maxTripDays?: number | string;
  /** Age of each traveller, from 1 to MAX_TRAVELLERS of them. */
  ages?: (number | string)[];
  /** Shorthand for `ages` with one traveller. Ignored if `ages` is given. */
  age?: number | string;
  /** Optional. Must be one of PROMO_CODES (any case); its discount is taken off every price. */
  promoCode?: string;
}

/** A quote row as stored in the database. */
export interface QuoteRecord {
  id: string;
  trip_type: TripType;
  /** Country name. Inbound quotes are always for Australia. */
  destination: string | null;
  max_trip_days: number | null;
  start_date: string;
  end_date: string;
  /** The first traveller's age. */
  traveller_age: number;
  /** JSON array of every traveller's age. Null on quotes made before quotes could have several travellers. */
  traveller_ages: string | null;
  promo_code: string | null;
  status: "draft" | "saved";
  plan_code: PlanCode | null;
  excess: number | null;
  total_price_cents: number | null;
  reference: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  created_at: string;
  saved_at: string | null;
  /** The account the quote belongs to, if it was started or saved while logged in. */
  user_id: string | null;
}

/** A user row as stored in the database. Never send this to the client: it has the password hash. */
export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

/** The logged-in user, as the API and pages see it. */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

/** One row of GET /api/account/quotes. */
export interface QuoteSummary {
  id: string;
  tripType: TripType;
  destination: string | null;
  startDate: string;
  endDate: string;
  status: "draft" | "saved";
  reference: string | null;
  planCode: PlanCode | null;
  excess: number | null;
  totalPriceCents: number | null;
  createdAt: string;
  savedAt: string | null;
}

export interface PlanPrices {
  code: PlanCode;
  name: string;
  /** Price in cents, keyed by excess amount in dollars. */
  prices: Record<string, number>;
}

export interface BenefitRow {
  key: string;
  label: string;
  limits: Partial<Record<PlanCode, string>>;
}

/** Response of GET /api/quotes/:id. */
export interface QuoteResponse {
  id: string;
  tripType: TripType;
  destination: Country | null;
  maxTripDays: number | null;
  startDate: string;
  endDate: string;
  /** Age of each traveller. */
  ages: number[];
  promoCode: string | null;
  /** Percentage off for the promo code, e.g. 10. Null if there's no valid code. */
  promoDiscountPercent: number | null;
  status: "draft" | "saved";
  saved: {
    planCode: PlanCode;
    excess: number;
    totalPriceCents: number;
    reference: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  excessOptions: number[];
  defaultExcess: number;
  plans: PlanPrices[];
  benefits: BenefitRow[];
}

export type FieldErrors = Record<string, string>;
