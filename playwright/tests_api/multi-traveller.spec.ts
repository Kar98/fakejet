import { test } from "../fixtures/extend";
import { expect, type APIRequestContext } from "@playwright/test";

const isoDate = (daysFromNow: number) => new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);
// 10 days inclusive, so every per-person price is a whole number of cents and totals add up exactly.
const dates = { departDate: isoDate(10), returnDate: isoDate(19) };

const TRIPS: Record<string, Record<string, unknown>> = {
  single: { tripType: "single", destination: "Japan", ...dates },
  annual: { tripType: "annual", destination: "Japan", departDate: dates.departDate, maxTripDays: 30 },
  inbound: { tripType: "inbound", ...dates },
};

async function getQuote(request: APIRequestContext, data: Record<string, unknown>) {
  const created = await request.post("/api/quotes", { data });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  return (await request.get(`/api/quotes/${id}`)).json();
}

async function comprehensivePrice(request: APIRequestContext, data: Record<string, unknown>): Promise<number> {
  const quote = await getQuote(request, data);
  return quote.plans.find((p: { code: string }) => p.code === "comprehensive").prices["200"];
}

test.describe("Multiple travellers", { tag: ["@KAN-8"] }, () => {
  for (const [name, trip] of Object.entries(TRIPS)) {
    test(`When quoting ${name} for several ages, then the price is the sum of each traveller's price`, async ({ request }) => {
      const ages = [10, 30, 60, 80];
      let sum = 0;
      for (const age of ages) sum += await comprehensivePrice(request, { ...trip, ages: [age] });
      expect(await comprehensivePrice(request, { ...trip, ages })).toBe(sum);
    });
  }

  test("When sending a single age, then the quote has one traveller", async ({ request }) => {
    expect((await getQuote(request, { ...TRIPS.single, age: 30 })).ages).toEqual([30]);
  });

  test("When sending 8 travellers, then the quote is created with all of them", async ({ request }) => {
    const ages = [0, 1, 20, 30, 40, 50, 70, 99];
    expect((await getQuote(request, { ...TRIPS.single, ages })).ages).toEqual(ages);
  });

  const invalid: { name: string; ages: unknown; field: string }[] = [
    { name: "9 travellers", ages: Array(9).fill(30), field: "traveller-age" },
    { name: "no travellers", ages: [], field: "traveller-age" },
    { name: "ages that aren't a list", ages: "30", field: "traveller-age" },
    { name: "a blank second age", ages: [30, ""], field: "traveller-age-2" },
    { name: "an invalid third age", ages: [30, 31, 100], field: "traveller-age-3" },
  ];
  for (const { name, ages, field } of invalid) {
    test(`When sending ${name}, then the request is rejected`, async ({ request }) => {
      const res = await request.post("/api/quotes", { data: { ...TRIPS.single, ages } });
      expect(res.status()).toBe(400);
      expect(Object.keys((await res.json()).errors)).toEqual([field]);
    });
  }

  test("When saving a quote for two travellers, then the saved price covers both", async ({ request }) => {
    const quote = await getQuote(request, { ...TRIPS.single, ages: [30, 60] });
    const email = "multi-traveller@example.test";
    const res = await request.post(`/api/quotes/${quote.id}/save`, {
      data: { planCode: "comprehensive", excess: 200, firstName: "Multi", lastName: "Traveller", email },
    });
    const { reference } = await res.json();
    const retrieved = await (await request.post("/api/quotes/retrieve", { data: { reference, email } })).json();
    const saved = await (await request.get(`/api/quotes/${retrieved.id}`)).json();
    expect(saved.ages).toEqual([30, 60]);
    expect(saved.saved.totalPriceCents).toBe(quote.plans[0].prices["200"]);
  });
});
