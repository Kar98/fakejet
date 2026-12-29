import { test } from "../fixtures/extend";
import { expect, type APIRequestContext } from "@playwright/test";

interface Country {
  name: string;
  region: "pacific" | "asia" | "europe" | "americas" | "africa_middle_east";
}

interface PlanPrices {
  code: "comprehensive" | "essentials" | "basic";
  name: string;
  prices: Record<string, number>;
}

interface QuoteResponse {
  id: string;
  promoCode: string | null;
  promoDiscountPercent: number | null;
  plans: PlanPrices[];
  saved: {
    planCode: string;
    excess: number;
    totalPriceCents: number;
    reference: string;
  } | null;
}

interface AccountQuotesResponse {
  quotes: {
    id: string;
    totalPriceCents: number | null;
  }[];
}

const BASE_MS = Date.now();
const DAY_MS = 86_400_000;

function isoDate(daysFromNow: number): string {
  return new Date(BASE_MS + daysFromNow * DAY_MS).toISOString().slice(0, 10);
}

// 10 days inclusive, so the base price is 10 × $10 = $100.
const TEN_DAY_DATES = { departDate: isoDate(10), returnDate: isoDate(19) };
// 1 day inclusive, so the base price is 1 × $10 = $10.
const ONE_DAY_DATES = { departDate: isoDate(10), returnDate: isoDate(10) };

async function createAndFetchQuote(
  request: APIRequestContext,
  payload: Record<string, unknown>,
): Promise<QuoteResponse> {
  const created = await request.post("/api/quotes", { data: payload });
  expect(created.status(), `POST /api/quotes failed for ${JSON.stringify(payload)}`).toBe(201);
  const { id } = (await created.json()) as { id: string };
  const fetched = await request.get(`/api/quotes/${id}`);
  expect(fetched.status()).toBe(200);
  return (await fetched.json()) as QuoteResponse;
}

function priceFor(quote: QuoteResponse, planCode: PlanPrices["code"], excess = "200"): number {
  const plan = quote.plans.find((p) => p.code === planCode);
  expect(plan, `Plan ${planCode} missing from quote ${quote.id}`).toBeDefined();
  const cents = plan!.prices[excess];
  expect(cents, `Excess ${excess} missing for plan ${planCode}`).toBeDefined();
  return cents!;
}

async function fetchAllCountries(request: APIRequestContext): Promise<Country[]> {
  const response = await request.get("/api/countries", { params: { all: "1" } });
  expect(response.status()).toBe(200);
  return (await response.json()) as Country[];
}

test.describe("Destination pricing tiers", () => {
  test(
    "When quoting a 10-day single trip for Tier 1 countries at age 30, then Comprehensive at $200 excess is 10000 cents each",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const destinations = ["Australia", "United Kingdom", "United States", "Canada", "New Zealand"];
      for (const destination of destinations) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          age: 30,
          ...TEN_DAY_DATES,
        });
        expect(priceFor(quote, "comprehensive", "200"), destination).toBe(10000);
      }
    },
  );

  test(
    "When quoting a 10-day single trip for Australia - Domestic Cruise at age 30, then $200 excess prices are 10000, 7500, and 5500 cents",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Australia - Domestic Cruise",
        age: 30,
        ...TEN_DAY_DATES,
      });

      expect(priceFor(quote, "comprehensive", "200")).toBe(10000);
      expect(priceFor(quote, "essentials", "200")).toBe(7500);
      expect(priceFor(quote, "basic", "200")).toBe(5500);
    },
  );

  test(
    "When quoting a 10-day single trip for every Asia-region country including Russia at age 30, then Comprehensive at $200 excess is 12000 cents each",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const countries = await fetchAllCountries(request);
      const asiaCountries = countries.filter((c) => c.region === "asia");

      expect(asiaCountries.length).toBeGreaterThan(0);
      expect(asiaCountries.map((c) => c.name)).toContain("Russia");

      for (const country of asiaCountries) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination: country.name,
          age: 30,
          ...TEN_DAY_DATES,
        });
        expect(priceFor(quote, "comprehensive", "200"), country.name).toBe(12000);
      }
    },
  );

  test(
    "When quoting a 10-day single trip for every Europe-region country except United Kingdom at age 30, then Comprehensive at $200 excess is 14000 cents each",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const countries = await fetchAllCountries(request);
      const tier3Europe = countries.filter((c) => c.region === "europe" && c.name !== "United Kingdom");

      expect(tier3Europe.length).toBeGreaterThan(0);

      for (const country of tier3Europe) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination: country.name,
          age: 30,
          ...TEN_DAY_DATES,
        });
        expect(priceFor(quote, "comprehensive", "200"), country.name).toBe(14000);
      }
    },
  );

  test(
    "When quoting a 10-day single trip for Tier 4 Pacific, Americas, and Africa and Middle East countries at age 30, then Comprehensive at $200 excess is 16000 cents each",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const countries = await fetchAllCountries(request);
      const pacificExclusions = new Set([
        "Australia",
        "New Zealand",
        "Australia - Domestic Cruise",
        "South West Pacific Cruise",
      ]);
      const americasExclusions = new Set(["United States", "Canada", "Argentina"]);

      const tier4Pacific = countries.filter((c) => c.region === "pacific" && !pacificExclusions.has(c.name));
      const tier4Americas = countries.filter((c) => c.region === "americas" && !americasExclusions.has(c.name));
      const tier4AfricaMiddleEast = countries.filter((c) => c.region === "africa_middle_east");

      expect(tier4Pacific.length).toBeGreaterThan(0);
      expect(tier4Americas.length).toBeGreaterThan(0);
      expect(tier4AfricaMiddleEast.length).toBeGreaterThan(0);

      for (const country of [...tier4Pacific, ...tier4Americas, ...tier4AfricaMiddleEast]) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination: country.name,
          age: 30,
          ...TEN_DAY_DATES,
        });
        expect(priceFor(quote, "comprehensive", "200"), country.name).toBe(16000);
      }
    },
  );

  test(
    "When quoting a 1-day single trip for Australia, Japan, France, and Brazil at age 30, then Comprehensive at $200 excess reflects each tier",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const cases = [
        { destination: "Australia", expectedCents: 1000 },
        { destination: "Japan", expectedCents: 1200 },
        { destination: "France", expectedCents: 1400 },
        { destination: "Brazil", expectedCents: 1600 },
      ];

      for (const { destination, expectedCents } of cases) {
        const quote = await createAndFetchQuote(request, {
          tripType: "single",
          destination,
          age: 30,
          ...ONE_DAY_DATES,
        });
        expect(priceFor(quote, "comprehensive", "200"), destination).toBe(expectedCents);
      }
    },
  );
});

test.describe("Country discounts", () => {
  test(
    "When quoting a 10-day single trip for Argentina at age 30, then $200 excess prices include the 10% country discount",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        age: 30,
        ...TEN_DAY_DATES,
      });

      expect(priceFor(quote, "comprehensive", "200")).toBe(14400);
      expect(priceFor(quote, "essentials", "200")).toBe(10800);
      expect(priceFor(quote, "basic", "200")).toBe(7920);
    },
  );

  test(
    "When quoting a 10-day single trip for Argentina at age 60, then Comprehensive prices across all excess options apply age loading and country discount",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        age: 60,
        ...TEN_DAY_DATES,
      });

      expect(priceFor(quote, "comprehensive", "0")).toBe(23400);
      expect(priceFor(quote, "comprehensive", "100")).toBe(20592);
      expect(priceFor(quote, "comprehensive", "200")).toBe(18720);
      expect(priceFor(quote, "comprehensive", "250")).toBe(17784);
      expect(priceFor(quote, "comprehensive", "500")).toBe(15912);
    },
  );
});

test.describe("Coupons with tiers and country discounts", () => {
  test(
    "When quoting a 10-day single trip for Argentina at age 30 with coupon WEBJET, then $200 excess prices apply both country discount and coupon",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "Argentina",
        age: 30,
        promoCode: "WEBJET",
        ...TEN_DAY_DATES,
      });

      expect(priceFor(quote, "comprehensive", "200")).toBe(12960);
      expect(priceFor(quote, "essentials", "200")).toBe(9720);
      expect(priceFor(quote, "basic", "200")).toBe(7128);
    },
  );

  test(
    "When quoting a 10-day single trip for France at age 30 with padded lowercase coupon, then promoCode is normalised and Comprehensive at $200 excess is 12600 cents",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const quote = await createAndFetchQuote(request, {
        tripType: "single",
        destination: "France",
        age: 30,
        promoCode: " webjet ",
        ...TEN_DAY_DATES,
      });

      expect(quote.promoCode).toBe("WEBJET");
      expect(quote.promoDiscountPercent).toBe(10);
      expect(priceFor(quote, "comprehensive", "200")).toBe(12600);
    },
  );
});

test.describe("Other trip types", () => {
  test(
    "When quoting a 10-day inbound trip at age 30, then $200 excess prices match Tier 1 rates with and without coupon WEBJET",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const standardQuote = await createAndFetchQuote(request, {
        tripType: "inbound",
        age: 30,
        ...TEN_DAY_DATES,
      });

      expect(standardQuote.plans.map((p) => p.code)).toEqual(["comprehensive", "essentials"]);
      expect(priceFor(standardQuote, "comprehensive", "200")).toBe(10000);
      expect(priceFor(standardQuote, "essentials", "200")).toBe(7500);

      const couponQuote = await createAndFetchQuote(request, {
        tripType: "inbound",
        age: 30,
        promoCode: "WEBJET",
        ...TEN_DAY_DATES,
      });

      expect(couponQuote.plans.map((p) => p.code)).toEqual(["comprehensive", "essentials"]);
      expect(priceFor(couponQuote, "comprehensive", "200")).toBe(9000);
      expect(priceFor(couponQuote, "essentials", "200")).toBe(6750);
    },
  );

  test(
    "When quoting an annual multitrip with 30 max days at age 30 for Tiers 1 to 4, then Comprehensive at $200 excess matches each tier",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const cases = [
        { destination: "New Zealand", expectedCents: 35000 },
        { destination: "Japan", expectedCents: 42000 },
        { destination: "France", expectedCents: 49000 },
        { destination: "Brazil", expectedCents: 56000 },
      ];

      for (const { destination, expectedCents } of cases) {
        const quote = await createAndFetchQuote(request, {
          tripType: "annual",
          destination,
          departDate: isoDate(10),
          maxTripDays: 30,
          age: 30,
        });
        expect(priceFor(quote, "comprehensive", "200"), destination).toBe(expectedCents);
      }
    },
  );

  test(
    "When quoting an annual multitrip with 30 max days at age 30 for Argentina, then Comprehensive at $200 excess applies country discount and optional coupon WEBJET",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const standardQuote = await createAndFetchQuote(request, {
        tripType: "annual",
        destination: "Argentina",
        departDate: isoDate(10),
        maxTripDays: 30,
        age: 30,
      });
      expect(priceFor(standardQuote, "comprehensive", "200")).toBe(50400);

      const couponQuote = await createAndFetchQuote(request, {
        tripType: "annual",
        destination: "Argentina",
        departDate: isoDate(10),
        maxTripDays: 30,
        age: 30,
        promoCode: "WEBJET",
      });
      expect(priceFor(couponQuote, "comprehensive", "200")).toBe(45360);
    },
  );
});

test.describe("Saved quotes pricing", () => {
  test(
    "When saving a 10-day Argentina quote at age 30 with coupon WEBJET, then saved and account quote totalPriceCents are 12960 cents",
    { tag: ["@KAN-6"] },
    async ({ request }) => {
      const email = `kan6-pricing-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
      const registerResponse = await request.post("/api/auth/register", {
        data: {
          firstName: "Pricing",
          lastName: "Tester",
          email,
          password: "Password123!",
        },
      });
      expect(registerResponse.status()).toBe(201);

      try {
        const created = await request.post("/api/quotes", {
          data: {
            tripType: "single",
            destination: "Argentina",
            age: 30,
            promoCode: "WEBJET",
            ...TEN_DAY_DATES,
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

        const quoteResponse = await request.get(`/api/quotes/${id}`);
        expect(quoteResponse.status()).toBe(200);
        const quote = (await quoteResponse.json()) as QuoteResponse;
        expect(quote.saved?.totalPriceCents).toBe(12960);

        const accountResponse = await request.get("/api/account/quotes");
        expect(accountResponse.status()).toBe(200);
        const accountQuotes = (await accountResponse.json()) as AccountQuotesResponse;
        const savedQuote = accountQuotes.quotes.find((q) => q.id === id);
        expect(savedQuote).toBeDefined();
        expect(savedQuote?.totalPriceCents).toBe(12960);
      } finally {
        await request.post("/api/auth/logout");
      }
    },
  );
});
