import { randomUUID } from "node:crypto";
import { test } from "../fixtures/extend";
import { expect, type APIRequestContext } from "@playwright/test";

interface QuotePlan {
  code: string;
  name: string;
  prices: Record<string, number>;
}

interface QuoteResponse {
  id: string;
  tripType: string;
  promoCode: string | null;
  promoDiscountPercent: number | null;
  status: string;
  saved: {
    planCode: string;
    excess: number;
    totalPriceCents: number;
    reference: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  plans: QuotePlan[];
}

interface AccountQuoteSummary {
  id: string;
  status: string;
  planCode: string | null;
  excess: number | null;
  totalPriceCents: number | null;
}

function dateRange(days: number, startOffsetDays = 10): { departDate: string; returnDate: string } {
  const startMs = Date.now() + startOffsetDays * 86_400_000;
  const endMs = startMs + (days - 1) * 86_400_000;
  return {
    departDate: new Date(startMs).toISOString().slice(0, 10),
    returnDate: new Date(endMs).toISOString().slice(0, 10),
  };
}

const TEN_DAY_DATES = dateRange(10);
const FIVE_DAY_DATES = dateRange(5);
const ONE_DAY_DATES = dateRange(1);

async function createAndFetchQuote(
  request: APIRequestContext,
  payload: Record<string, unknown>,
): Promise<QuoteResponse> {
  const created = await request.post("/api/quotes", { data: payload });
  expect(created.status(), `POST /api/quotes for ${JSON.stringify(payload)}`).toBe(201);
  const { id } = (await created.json()) as { id: string };

  const fetched = await request.get(`/api/quotes/${id}`);
  expect(fetched.status(), `GET /api/quotes/${id}`).toBe(200);
  return (await fetched.json()) as QuoteResponse;
}

function planPriceAtExcess(quote: QuoteResponse, planCode: string, excess: string): number {
  const plan = quote.plans.find((p) => p.code === planCode);
  expect(plan, `Expected plan "${planCode}" in quote ${quote.id}`).toBeDefined();
  const cents = plan!.prices[excess];
  expect(cents, `Expected price for plan "${planCode}" at excess "${excess}"`).toBeDefined();
  return cents!;
}

function pricesByPlanAtExcess(quote: QuoteResponse, excess: string): Record<string, number> {
  return Object.fromEntries(quote.plans.map((p) => [p.code, p.prices[excess]!]));
}

const TIER_1_DESTINATIONS = [
  "Australia",
  "United Kingdom",
  "United States",
  "Canada",
  "New Zealand",
  "Australia - Domestic Cruise",
  "South West Pacific Cruise",
] as const;

const ASIA_COUNTRIES = [
  "Indonesia",
  "Japan",
  "Thailand",
  "Vietnam",
  "Singapore",
  "Malaysia",
  "Philippines",
  "China",
  "Hong Kong",
  "South Korea",
  "Taiwan",
  "India",
  "Sri Lanka",
  "Nepal",
  "Cambodia",
  "Laos",
  "Maldives",
  "Russia",
] as const;

const EUROPE_TIER_3_COUNTRIES = [
  "Ireland",
  "France",
  "Italy",
  "Spain",
  "Portugal",
  "Germany",
  "Netherlands",
  "Belgium",
  "Switzerland",
  "Austria",
  "Greece",
  "Croatia",
  "Turkey",
  "Norway",
  "Sweden",
  "Denmark",
  "Finland",
  "Iceland",
  "Czech Republic",
  "Poland",
  "Hungary",
] as const;

const TIER_4_COUNTRIES = [
  // Pacific (non-cruise, excluding Tier 1 Australia and New Zealand)
  "Fiji",
  "New Caledonia",
  "Vanuatu",
  "Samoa",
  "Tonga",
  "Papua New Guinea",
  "Cook Islands",
  "French Polynesia",
  // Americas (excluding Tier 1 United States and Canada, and excluding discounted Argentina)
  "Mexico",
  "Brazil",
  "Chile",
  "Peru",
  "Colombia",
  "Costa Rica",
  // Africa & Middle East
  "South Africa",
  "Kenya",
  "Tanzania",
  "Morocco",
  "Egypt",
  "United Arab Emirates",
  "Qatar",
  "Jordan",
  "Israel",
] as const;

test.describe("Single trip pricing", () => {
  test(
    "When quoting a 5-day single trip to Thailand at age 30, then $200 excess prices are 7200, 5400, and 3960 cents",
    { tag: ["@KAN-7"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Thailand",
        ...FIVE_DAY_DATES,
        age: 30,
      });

      expect(pricesByPlanAtExcess(quote, "200")).toEqual({
        comprehensive: 7200,
        essentials: 5400,
        basic: 3960,
      });
    },
  );

  test(
    "When quoting a 10-day single trip for every Tier 1 country and both cruises at age 30, then $200 excess prices are 12000, 9000, and 6600 cents each",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const actual: Record<string, Record<string, number>> = {};
      for (const destination of TIER_1_DESTINATIONS) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          ...TEN_DAY_DATES,
          age: 30,
        });
        actual[destination] = pricesByPlanAtExcess(quote, "200");
      }

      const expected = Object.fromEntries(
        TIER_1_DESTINATIONS.map((destination) => [
          destination,
          { comprehensive: 12000, essentials: 9000, basic: 6600 },
        ]),
      );
      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting a 10-day single trip for every Asia-region country including Russia at age 30, then Comprehensive at $200 excess is 14400 cents each",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const actual: Record<string, number> = {};
      for (const destination of ASIA_COUNTRIES) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          ...TEN_DAY_DATES,
          age: 30,
        });
        actual[destination] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      const expected = Object.fromEntries(ASIA_COUNTRIES.map((country) => [country, 14400]));
      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting a 10-day single trip for every Europe-region country except United Kingdom at age 30, then Comprehensive at $200 excess is 16800 cents each",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const actual: Record<string, number> = {};
      for (const destination of EUROPE_TIER_3_COUNTRIES) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          ...TEN_DAY_DATES,
          age: 30,
        });
        actual[destination] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      const expected = Object.fromEntries(EUROPE_TIER_3_COUNTRIES.map((country) => [country, 16800]));
      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting a 10-day single trip for Tier 4 Pacific, non-discounted Americas, and Africa and Middle East countries at age 30, then Comprehensive at $200 excess is 19200 cents each",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const actual: Record<string, number> = {};
      for (const destination of TIER_4_COUNTRIES) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          ...TEN_DAY_DATES,
          age: 30,
        });
        actual[destination] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      const expected = Object.fromEntries(TIER_4_COUNTRIES.map((country) => [country, 19200]));
      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting a 1-day single trip for Australia, Japan, France, and Brazil at age 30, then Comprehensive at $200 excess is 1200, 1440, 1680, and 1920 cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const expected: Record<string, number> = {
        Australia: 1200,
        Japan: 1440,
        France: 1680,
        Brazil: 1920,
      };
      const actual: Record<string, number> = {};

      for (const destination of Object.keys(expected)) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          ...ONE_DAY_DATES,
          age: 30,
        });
        actual[destination] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting a 10-day single trip to Australia at ages 17, 18, 50, 65, and 75, then Comprehensive at $200 excess is 6000, 12000, 15600, 21600, and 31200 cents",
    { tag: ["@KAN-7"] },
    async ({ request }) => {
      const expected: Record<string, number> = {
        "17": 6000,
        "18": 12000,
        "50": 15600,
        "65": 21600,
        "75": 31200,
      };
      const actual: Record<string, number> = {};

      for (const ageKey of Object.keys(expected)) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination: "Australia",
          ...TEN_DAY_DATES,
          age: Number(ageKey),
        });
        actual[ageKey] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      expect(actual).toEqual(expected);
    },
  );
});

test.describe("Country discounts", () => {
  test(
    "When quoting a 10-day single trip for Argentina at age 30, then $200 excess prices are 17280, 12960, and 9504 cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        ...TEN_DAY_DATES,
        age: 30,
      });

      expect(pricesByPlanAtExcess(quote, "200")).toEqual({
        comprehensive: 17280,
        essentials: 12960,
        basic: 9504,
      });
    },
  );

  test(
    "When quoting a 10-day single trip for Argentina at age 60, then Comprehensive prices across all excess options match expected cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        ...TEN_DAY_DATES,
        age: 60,
      });

      const comprehensive = quote.plans.find((p) => p.code === "comprehensive");
      expect(comprehensive).toBeDefined();
      expect(comprehensive!.prices).toEqual({
        "0": 28080,
        "100": 24710,
        "200": 22464,
        "250": 21341,
        "500": 19094,
      });
    },
  );
});

test.describe("Coupons with tiers and country discounts", () => {
  test(
    "When quoting a 10-day single trip for Argentina at age 30 with coupon WEBJET, then $200 excess prices are 15552, 11664, and 8554 cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        ...TEN_DAY_DATES,
        age: 30,
        promoCode: "WEBJET",
      });

      expect(pricesByPlanAtExcess(quote, "200")).toEqual({
        comprehensive: 15552,
        essentials: 11664,
        basic: 8554,
      });
    },
  );

  test(
    "When quoting a 10-day single trip for France at age 30 with padded lowercase coupon, then promoCode is normalised and Comprehensive at $200 excess is 15120 cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "France",
        ...TEN_DAY_DATES,
        age: 30,
        promoCode: " webjet ",
      });

      expect(quote.promoCode).toBe("WEBJET");
      expect(quote.promoDiscountPercent).toBe(10);
      expect(planPriceAtExcess(quote, "comprehensive", "200")).toBe(15120);
    },
  );
});

test.describe("Inbound and annual multitrip pricing", () => {
  test(
    "When quoting a 10-day inbound trip at age 30 with and without coupon WEBJET, then only Comprehensive and Essentials appear at $200 excess",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const withoutCoupon = await createAndFetchQuote(request, {
        tripType: "inbound",
        ...TEN_DAY_DATES,
        age: 30,
      });
      expect(pricesByPlanAtExcess(withoutCoupon, "200")).toEqual({
        comprehensive: 12000,
        essentials: 9000,
      });

      const withCoupon = await createAndFetchQuote(request, {
        tripType: "inbound",
        ...TEN_DAY_DATES,
        age: 30,
        promoCode: "WEBJET",
      });
      expect(pricesByPlanAtExcess(withCoupon, "200")).toEqual({
        comprehensive: 10800,
        essentials: 8100,
      });
    },
  );

  test(
    "When quoting an annual multitrip for New Zealand, Japan, France, and Brazil at age 30, then Comprehensive at $200 excess remains 35000, 42000, 49000, and 56000 cents",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const expected: Record<string, number> = {
        "New Zealand": 35000,
        Japan: 42000,
        France: 49000,
        Brazil: 56000,
      };
      const actual: Record<string, number> = {};

      for (const destination of Object.keys(expected)) {
        const quote = await createAndFetchQuote(request, {
          tripType: "annual",
          destination,
          departDate: TEN_DAY_DATES.departDate,
          maxTripDays: 30,
          age: 30,
        });
        actual[destination] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      expect(actual).toEqual(expected);
    },
  );

  test(
    "When quoting an annual multitrip for Argentina at age 30, then Comprehensive at $200 excess remains 50400 cents without a coupon and 45360 cents with WEBJET",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const baseAnnual = {
        tripType: "annual",
        destination: "Argentina",
        departDate: TEN_DAY_DATES.departDate,
        maxTripDays: 30,
        age: 30,
      };

      const withoutCoupon = await createAndFetchQuote(request, baseAnnual);
      expect(planPriceAtExcess(withoutCoupon, "comprehensive", "200")).toBe(50400);

      const withCoupon = await createAndFetchQuote(request, { ...baseAnnual, promoCode: "WEBJET" });
      expect(planPriceAtExcess(withCoupon, "comprehensive", "200")).toBe(45360);
    },
  );

  test(
    "When quoting an annual multitrip to Australia at age 30 with maxTripDays of 15, 30, 45, and 60, then Comprehensive at $200 excess remains 29750, 35000, 40250, and 45500 cents",
    { tag: ["@KAN-7"] },
    async ({ request }) => {
      const expected: Record<string, number> = {
        "15": 29750,
        "30": 35000,
        "45": 40250,
        "60": 45500,
      };
      const actual: Record<string, number> = {};

      for (const maxDaysKey of Object.keys(expected)) {
        const quote = await createAndFetchQuote(request, {
          tripType: "annual",
          destination: "Australia",
          departDate: TEN_DAY_DATES.departDate,
          maxTripDays: Number(maxDaysKey),
          age: 30,
        });
        actual[maxDaysKey] = planPriceAtExcess(quote, "comprehensive", "200");
      }

      expect(actual).toEqual(expected);
    },
  );
});

test.describe("Saved and account quotes", () => {
  test(
    "When saving a 10-day Argentina quote with coupon WEBJET, then quote and account APIs return 15552 cents and retrieve returns its id",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ request }) => {
      const email = `pricing-${randomUUID()}@example.test`;
      const registerResponse = await request.post("/api/auth/register", {
        data: {
          firstName: "Pricing",
          lastName: "Tester",
          email,
          password: "TestPassword123!",
        },
      });
      expect(registerResponse.status()).toBe(201);

      try {
        const created = await request.post("/api/quotes", {
          data: {
            tripType: "single",
            destination: "Argentina",
            ...TEN_DAY_DATES,
            age: 30,
            promoCode: "WEBJET",
          },
        });
        expect(created.status()).toBe(201);
        const { id } = (await created.json()) as { id: string };

        const saveResponse = await request.post(`/api/quotes/${id}/save`, {
          data: {
            planCode: "comprehensive",
            excess: 200,
            firstName: "Pricing",
            lastName: "Tester",
            email,
          },
        });
        expect(saveResponse.status()).toBe(200);
        const { reference } = (await saveResponse.json()) as { reference: string };
        expect(reference).toMatch(/^FJ-\d{6}$/);

        const quoteResponse = await request.get(`/api/quotes/${id}`);
        expect(quoteResponse.status()).toBe(200);
        const quote = (await quoteResponse.json()) as QuoteResponse;
        expect(quote.status).toBe("saved");
        expect(quote.saved?.totalPriceCents).toBe(15552);
        expect(quote.saved?.reference).toBe(reference);

        const accountResponse = await request.get("/api/account/quotes");
        expect(accountResponse.status()).toBe(200);
        const { quotes } = (await accountResponse.json()) as { quotes: AccountQuoteSummary[] };
        const accountQuote = quotes.find((q) => q.id === id);
        expect(accountQuote).toBeDefined();
        expect(accountQuote?.totalPriceCents).toBe(15552);

        const retrieveResponse = await request.post("/api/quotes/retrieve", {
          data: { reference, email },
        });
        expect(retrieveResponse.status()).toBe(200);
        const retrieved = (await retrieveResponse.json()) as { id: string };
        expect(retrieved.id).toBe(id);
      } finally {
        await request.post("/api/auth/logout");
      }
    },
  );
});
