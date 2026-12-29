import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

const BASE_MS = Date.now();
const DAY_MS = 86_400_000;

function isoDate(daysFromNow: number): string {
  return new Date(BASE_MS + daysFromNow * DAY_MS).toISOString().slice(0, 10);
}

test.describe("Pricing tiers UI display", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test(
    "When submitting a 10-day Argentina quote with coupon WEBJET, then Plan Options displays discounted prices at $200 and $0.00 excess",
    { tag: ["@KAN-6"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const option = page
        .getByRole("listbox", { name: "Destination suggestions" })
        .getByRole("option", { name: "Argentina", exact: true });

      await expect(async () => {
        await destination.fill("");
        await destination.fill("Argentina");
        await expect(option).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
      await option.click();

      await page.getByLabel("Departing").fill(isoDate(10));
      await page.getByLabel("Returning").fill(isoDate(19));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Add Promo Code" }).click();
      await page.getByLabel("Promo code").fill("WEBJET");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();

      const excessSelect = page.getByLabel("Excess");
      await expect(excessSelect).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$129.60");
      await expect(page.locator("#plan-essentials-price")).toHaveText("$97.20");
      await expect(page.locator("#plan-basic-price")).toHaveText("$71.28");

      await excessSelect.selectOption("0");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$162.00");
    },
  );

  test(
    "When submitting a 10-day single trip by picking England from Popular Destinations at age 30, then Plan Options shows United Kingdom and $100.00 Comprehensive at $200 excess",
    { tag: ["@KAN-6"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
      await panel.getByRole("option", { name: "England", exact: true }).click();

      await page.getByLabel("Departing").fill(isoDate(10));
      await page.getByLabel("Returning").fill(isoDate(19));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-destination")).toHaveText("United Kingdom");
      await expect(page.getByLabel("Excess")).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$100.00");
    },
  );
});
