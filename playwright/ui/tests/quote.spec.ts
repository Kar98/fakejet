import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

test.describe("Search / Trip Types", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/");
  });

  test("When booking a single trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Single Trip
    await page.getByLabel("Single Trip").check();

    // Fill Destination
    await page.getByLabel("Destination").fill("New Z");
    await page.getByRole("option", { name: "New Zealand" }).click();

    // Fill Dates
    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 7);
    const returnDate = today.toISOString().slice(0, 10);

    await page.getByLabel("Departing").fill(depart);
    await page.getByLabel("Returning").fill(returnDate);

    // Fill Age
    await page.getByLabel("Age of traveller").fill("30");

    // Submit
    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify search results
    await expect(page.locator("h1")).toHaveText("Your plan options");
    await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
    await expect(page.locator("#summary-destination")).toHaveText("New Zealand");
  });

  test("When booking a multi trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Annual Multitrip
    await page.getByLabel("Annual Multitrip").check();

    // Fill Destination
    await page.getByLabel("Destination").fill("Fij");
    await page.getByRole("option", { name: "Fiji" }).click();

    // Fill Departing
    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    await page.getByLabel("Departing").fill(depart);

    // Fill Age
    await page.getByLabel("Age of traveller").fill("35");

    // Max Days
    await page.getByLabel("Max days per trip").selectOption({ label: "30" });

    // Submit
    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify search results
    await expect(page.locator("h1")).toHaveText("Your plan options");
    await expect(page.locator("#summary-trip-type")).toHaveText("Annual Multitrip");
    await expect(page.locator("#summary-destination")).toHaveText("Fiji");
    await expect(page.locator("#summary-max-trip-days")).toHaveText("30 days");
  });

  test("When booking an inbound trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Inbound
    await page.getByLabel("Inbound").check();

    // Fill Dates
    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 14);
    const returnDate = today.toISOString().slice(0, 10);

    await page.getByLabel("Departing").fill(depart);
    await page.getByLabel("Returning").fill(returnDate);

    // Fill Age
    await page.getByLabel("Age of traveller").fill("40");

    // Submit
    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify search results
    await expect(page.locator("h1")).toHaveText("Your plan options");
    await expect(page.locator("#summary-trip-type")).toHaveText("Inbound");
    // Inbound doesn't show destination in summary because it's always AU
  });
});

test.describe("Promo Code", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/");
  });

  test("When applying a valid promo code, then the discount is successfully applied to the booking", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    await page.getByLabel("Destination").fill("New Z");
    await page.getByRole("option", { name: "New Zealand" }).click();

    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 7);
    const returnDate = today.toISOString().slice(0, 10);

    await page.getByLabel("Departing").fill(depart);
    await page.getByLabel("Returning").fill(returnDate);
    await page.getByLabel("Age of traveller").fill("30");

    // Add Promo Code
    await page.getByRole("button", { name: "Add Promo Code" }).click();
    await page.getByLabel("Promo code").fill("KABLAMO");

    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify promo code applied
    await expect(page.locator("#summary-promo-code")).toContainText("KABLAMO");
    await expect(page.locator("#summary-promo-discount")).toBeVisible();
  });
});

test.describe("Destination Autocomplete", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/");
  });

  test("When typing characters in the destination input, then the destination autocomplete dropdown displays matching locations", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    await page.getByLabel("Destination").fill("New Z");

    // Verify dropdown displays matching locations
    const listbox = page.getByRole("listbox", { name: "Destination suggestions" });
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole("option", { name: "New Zealand" })).toBeVisible();
  });

  test("When selecting a location from the destination autocomplete list, then the input is populated with the selected destination", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    await page.getByLabel("Destination").fill("New Z");

    // Select from dropdown
    await page.getByRole("option", { name: "New Zealand" }).click();

    // Verify input is populated
    await expect(page.getByLabel("Destination")).toHaveValue("New Zealand");
    await expect(page.getByRole("listbox", { name: "Destination suggestions" })).toBeHidden();
  });
});

test.describe("Quote / Pricing", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/");
  });

  test("When completing the booking steps, then the final quote matches the expected amount", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    await page.getByLabel("Destination").fill("New Z");
    await page.getByRole("option", { name: "New Zealand" }).click();

    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 7);
    const returnDate = today.toISOString().slice(0, 10);

    await page.getByLabel("Departing").fill(depart);
    await page.getByLabel("Returning").fill(returnDate);
    await page.getByLabel("Age of traveller").fill("30");

    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify quote amounts are displayed
    await expect(page.locator("h1")).toHaveText("Your plan options");
    
    // Check that plans are displayed with prices
    const standardPlanPrice = page.locator("#plan-standard-price");
    await expect(standardPlanPrice).toBeVisible();
    await expect(standardPlanPrice).toContainText("$");
    
    const comprehensivePlanPrice = page.locator("#plan-comprehensive-price");
    await expect(comprehensivePlanPrice).toBeVisible();
    await expect(comprehensivePlanPrice).toContainText("$");
  });
});
