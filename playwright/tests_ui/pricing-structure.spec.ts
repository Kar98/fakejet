import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

function dateRange(days: number, startOffsetDays = 10): { departDate: string; returnDate: string } {
  const startMs = Date.now() + startOffsetDays * 86_400_000;
  const endMs = startMs + (days - 1) * 86_400_000;
  return {
    departDate: new Date(startMs).toISOString().slice(0, 10),
    returnDate: new Date(endMs).toISOString().slice(0, 10),
  };
}

test.describe("Pricing structure UI display", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test(
    "When submitting a 10-day Argentina quote with coupon WEBJET at age 30, then Plan Options displays discounted prices at $200 and $0.00 excess",
    { tag: ["@KAN-6"] },
    async ({ page }) => {
      const { departDate, returnDate } = dateRange(10);

      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const argentinaOption = page.getByRole("option", { name: "Argentina", exact: true });
      await expect(async () => {
        await destination.clear();
        await destination.fill("Arg");
        await expect(argentinaOption).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
      await argentinaOption.click();
      await expect(destination).toHaveValue("Argentina");

      await page.getByLabel("Departing").fill(departDate);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Add Promo Code" }).click();
      await page.getByLabel("Promo code").fill("WEBJET");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.getByLabel("Excess")).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$129.60");
      await expect(page.locator("#plan-essentials-price")).toHaveText("$97.20");
      await expect(page.locator("#plan-basic-price")).toHaveText("$71.28");

      await page.getByLabel("Excess").selectOption({ label: "$0.00" });
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$162.00");
    },
  );

  test(
    "When submitting a 10-day single trip by picking England from Popular Destinations at age 30, then Plan Options shows United Kingdom and Comprehensive $100.00 at $200 excess",
    { tag: ["@KAN-6"] },
    async ({ page }) => {
      const { departDate, returnDate } = dateRange(10);

      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
      await panel.getByRole("option", { name: "England", exact: true }).click();
      await expect(destination).toHaveValue("England");

      await page.getByLabel("Departing").fill(departDate);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-destination")).toHaveText("United Kingdom");
      await expect(page.getByLabel("Excess")).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$100.00");
    },
  );
});
