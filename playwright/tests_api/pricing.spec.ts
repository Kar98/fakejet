import { test } from "../fixtures/extend";
import { expect, type APIRequestContext } from "@playwright/test";

/** Creates a quote for a 30 year old and returns the Comprehensive price in cents at the default $200 excess. */
async function comprehensivePrice(request: APIRequestContext, trip: Record<string, unknown>): Promise<number> {
  const created = await request.post("/api/quotes", { data: { age: 30, ...trip } });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  const quote = await (await request.get(`/api/quotes/${id}`)).json();
  return quote.plans.find((p: { code: string }) => p.code === "comprehensive").prices["200"];
}

function isoDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);
}

// 10 days inclusive, so the base price is 10 × $12 = $120.
const dates = { departDate: isoDate(10), returnDate: isoDate(19) };

test.describe("Quote pricing tiers", () => {
  const cases = [
    { destination: "Australia", rule: "Tier 1", cents: 12000 },
    { destination: "United Kingdom", rule: "Tier 1", cents: 12000 },
    { destination: "United States", rule: "Tier 1", cents: 12000 },
    { destination: "Canada", rule: "Tier 1", cents: 12000 },
    { destination: "New Zealand", rule: "Tier 1", cents: 12000 },
    { destination: "Australia - Domestic Cruise", rule: "Tier 1", cents: 12000 },
    { destination: "South West Pacific Cruise", rule: "Tier 1", cents: 12000 },
    { destination: "Japan", rule: "Tier 2", cents: 14400 },
    { destination: "Russia", rule: "Tier 2", cents: 14400 },
    { destination: "France", rule: "Tier 3", cents: 16800 },
    { destination: "Fiji", rule: "Tier 4", cents: 19200 },
    { destination: "United Arab Emirates", rule: "Tier 4", cents: 19200 },
    { destination: "Brazil", rule: "Tier 4", cents: 19200 },
    { destination: "Argentina", rule: "Tier 4 less the 10% country discount", cents: 17280 },
  ];
  for (const { destination, rule, cents } of cases) {
    test(
      `When quoting a single trip to ${destination}, then the price is ${rule}`,
      { tag: ["@KAN-7"] },
      async ({ request }) => {
        expect(await comprehensivePrice(request, { tripType: "single", destination, ...dates })).toBe(cents);
      },
    );
  }

  test("When quoting an inbound trip, then the price is Tier 1", { tag: ["@KAN-7"] }, async ({ request }) => {
    expect(await comprehensivePrice(request, { tripType: "inbound", ...dates })).toBe(12000);
  });

  test(
    "When quoting an annual multitrip, then the tier and discount apply to the flat annual price",
    { tag: ["@KAN-7"] },
    async ({ request }) => {
      const annual = { tripType: "annual", departDate: isoDate(10), maxTripDays: 30 };
      expect(await comprehensivePrice(request, { ...annual, destination: "New Zealand" })).toBe(35000);
      expect(await comprehensivePrice(request, { ...annual, destination: "Argentina" })).toBe(50400);
    },
  );
});
