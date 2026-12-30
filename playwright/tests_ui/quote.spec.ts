import { test } from "../fixtures/extend";
import { expect, type Page } from "@playwright/test";

async function selectDestinationOption(page: Page, query: string, optionName: string) {
  const destination = page.getByRole("combobox", { name: "Destination" });
  const option = page.getByRole("option", { name: optionName, exact: true });
  await expect(async () => {
    await destination.clear();
    await destination.fill(query);
    await expect(option).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 10000 });
  await option.click();
}

test.describe("Search / Trip Types", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test("When booking a single trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Single Trip
    await page.getByLabel("Single Trip").check();

    // Fill Destination
    await selectDestinationOption(page, "New Z", "New Zealand");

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
    await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
    await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
    await expect(page.locator("#summary-destination")).toHaveText("New Zealand");
  });

  test("When booking a multi trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Annual Multitrip and wait for AnnualForm to mount after hydration
    await expect(async () => {
      await page.getByLabel("Annual Multitrip").check();
      await expect(page.getByLabel("Max days per trip")).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 10000 });

    // Fill Destination
    await selectDestinationOption(page, "Fij", "Fiji");

    // Fill Departing
    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    await page.getByLabel("Departing").fill(depart);

    // Fill Age
    await page.getByLabel("Age of traveller").fill("35");

    // Max Days
    await page.getByLabel("Max days per trip").selectOption({ label: "30 days" });

    // Submit
    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify search results
    await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
    await expect(page.locator("#summary-trip-type")).toHaveText("Annual Multitrip");
    await expect(page.locator("#summary-destination")).toHaveText("Fiji");
    await expect(page.locator("#summary-max-trip-days")).toHaveText("30 days");
  });

  test("When booking an inbound trip with valid details, then the search results display correctly", async ({ page }) => {
    // Select Inbound and wait for InboundForm to mount after hydration
    await expect(async () => {
      await page.getByLabel("Inbound").check();
      await expect(page.getByLabel("Destination")).toHaveValue("Australia inbound", { timeout: 2000 });
      await expect(page.getByLabel("Destination")).toBeDisabled();
    }).toPass({ timeout: 10000 });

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
    await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
    await expect(page.locator("#summary-trip-type")).toHaveText("Inbound");
    // Inbound doesn't show destination in summary because it's always AU
  });
});

test.describe("Promo Code", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test("When applying a valid promo code, then the discount is successfully applied to the booking", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    await selectDestinationOption(page, "New Z", "New Zealand");

    const today = new Date();
    const depart = today.toISOString().slice(0, 10);
    today.setDate(today.getDate() + 7);
    const returnDate = today.toISOString().slice(0, 10);

    await page.getByLabel("Departing").fill(depart);
    await page.getByLabel("Returning").fill(returnDate);
    await page.getByLabel("Age of traveller").fill("30");

    // Add Promo Code
    await page.getByRole("button", { name: "Add Promo Code" }).click();
    await page.getByLabel("Promo code").fill("WEBJET");

    await page.getByRole("button", { name: "Get my quote" }).click();

    // Verify promo code applied
    await expect(page.locator("#summary-promo-code")).toContainText("WEBJET");
    await expect(page.locator("#summary-promo-discount")).toBeVisible();
  });
});

test.describe("Destination Autocomplete", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test("When typing characters in the destination input, then the destination autocomplete dropdown displays matching locations", async ({ page }) => {
    await page.getByLabel("Single Trip").check();
    const destination = page.getByRole("combobox", { name: "Destination" });
    const listbox = page.getByRole("listbox", { name: "Destination suggestions" });

    // Verify dropdown displays matching locations
    await expect(async () => {
      await destination.clear();
      await destination.fill("New Z");
      await expect(listbox).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 10000 });
    await expect(listbox.getByRole("option", { name: "New Zealand" })).toBeVisible();
  });

  test("When selecting a location from the destination autocomplete list, then the input is populated with the selected destination", async ({ page }) => {
    await page.getByLabel("Single Trip").check();

    // Select from dropdown
    await selectDestinationOption(page, "New Z", "New Zealand");

    // Verify input is populated
    await expect(page.getByRole("combobox", { name: "Destination" })).toHaveValue("New Zealand");
    await expect(page.getByRole("listbox", { name: "Destination suggestions" })).toBeHidden();
  });
});

test.describe("Quote / Pricing", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test(
    "When completing the booking steps, then the final quote matches the expected amount",
    { tag: ["@KAN-7"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const option = page.getByRole("option", { name: "New Zealand", exact: true });
      await expect(async () => {
        await destination.clear();
        await destination.fill("New Z");
        await expect(option).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
      await option.click();
      await expect(destination).toHaveValue("New Zealand");

      const startMs = Date.now();
      const depart = new Date(startMs).toISOString().slice(0, 10);
      const returnDate = new Date(startMs + 7 * 86_400_000).toISOString().slice(0, 10);

      await page.getByLabel("Departing").fill(depart);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      // Verify quote amounts are displayed
      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.getByLabel("Excess")).toHaveValue("200");

      // Expected prices (src/lib/pricing.ts): New Zealand is Tier 1, so $12/day with no increase,
      // and the trip is 8 days inclusive, so Comprehensive = 8 × $12 = $96.00.
      // Age 30 has no loading, and the default $200 excess has no adjustment.
      // Essentials is 0.75 and Basic is 0.55 of the Comprehensive price.
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$96.00");
      await expect(page.locator("#plan-essentials-price")).toHaveText("$72.00");
      await expect(page.locator("#plan-basic-price")).toHaveText("$52.80");
    },
  );
});
