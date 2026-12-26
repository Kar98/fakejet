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

// 10 days inclusive, so the base price is 10 × $10 = $100.
const dates = { departDate: isoDate(10), returnDate: isoDate(19) };

test.describe("Quote pricing tiers", () => {
  const cases = [
    { code: "AU", rule: "Tier 1", cents: 10000 },
    { code: "GB", rule: "Tier 1", cents: 10000 },
    { code: "US", rule: "Tier 1", cents: 10000 },
    { code: "CA", rule: "Tier 1", cents: 10000 },
    { code: "NZ", rule: "Tier 1", cents: 10000 },
    { code: "CRUISE-AU", rule: "Tier 1", cents: 10000 },
    { code: "CRUISE-SWP", rule: "Tier 1", cents: 10000 },
    { code: "JP", rule: "Tier 2", cents: 12000 },
    { code: "RU", rule: "Tier 2", cents: 12000 },
    { code: "FR", rule: "Tier 3", cents: 14000 },
    { code: "FJ", rule: "Tier 4", cents: 16000 },
    { code: "AE", rule: "Tier 4", cents: 16000 },
    { code: "BR", rule: "Tier 4", cents: 16000 },
    { code: "AR", rule: "Tier 4 less the 10% country discount", cents: 14400 },
  ];
  for (const { code, rule, cents } of cases) {
    test(`When quoting a single trip to ${code}, then the price is ${rule}`, async ({ request }) => {
      expect(await comprehensivePrice(request, { tripType: "single", destinationCode: code, ...dates })).toBe(cents);
    });
  }

  test("When quoting an inbound trip, then the price is Tier 1", async ({ request }) => {
    expect(await comprehensivePrice(request, { tripType: "inbound", ...dates })).toBe(10000);
  });

  test("When quoting an annual multitrip, then the tier and discount apply to the flat annual price", async ({ request }) => {
    const annual = { tripType: "annual", departDate: isoDate(10), maxTripDays: 30 };
    expect(await comprehensivePrice(request, { ...annual, destinationCode: "NZ" })).toBe(35000);
    expect(await comprehensivePrice(request, { ...annual, destinationCode: "AR" })).toBe(50400);
  });
});
