import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

test.describe("GET /api/countries", () => {
  test("When searching for part of a country name, then the matching country is returned", async ({ request }) => {
    const response = await request.get("/api/countries", { params: { q: "New Z" } });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual([expect.objectContaining({ code: "NZ", name: "New Zealand" })]);
  });
});
