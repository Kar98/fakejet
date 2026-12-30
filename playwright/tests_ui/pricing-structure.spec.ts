import { randomUUID } from "node:crypto";
import { test } from "../fixtures/extend";
import { expect, type Page } from "@playwright/test";

function dateRange(days: number, startOffsetDays = 10): { departDate: string; returnDate: string } {
  const startMs = Date.now() + startOffsetDays * 86_400_000;
  const endMs = startMs + (days - 1) * 86_400_000;
  return {
    departDate: new Date(startMs).toISOString().slice(0, 10),
    returnDate: new Date(endMs).toISOString().slice(0, 10),
  };
}

async function selectDestinationByAutocomplete(page: Page, query: string, optionName: string) {
  const destination = page.getByRole("combobox", { name: "Destination" });
  const option = page.getByRole("option", { name: optionName, exact: true });
  await expect(async () => {
    await destination.clear();
    await destination.fill(query);
    await expect(option).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 10000 });
  await option.click();
  await expect(destination).toHaveValue(optionName);
}

test.describe("Pricing structure UI display", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test(
    "When submitting a 5-day single trip to Thailand at age 30, then Plan Options displays $72.00, $54.00, and $39.60 at $200 excess",
    { tag: ["@KAN-7"] },
    async ({ page }) => {
      const { departDate, returnDate } = dateRange(5);

      await page.getByLabel("Single Trip").check();
      await selectDestinationByAutocomplete(page, "Tha", "Thailand");

      await page.getByLabel("Departing").fill(departDate);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.getByLabel("Excess")).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$72.00");
      await expect(page.locator("#plan-essentials-price")).toHaveText("$54.00");
      await expect(page.locator("#plan-basic-price")).toHaveText("$39.60");
    },
  );

  test(
    "When submitting a 10-day Argentina quote with coupon WEBJET at age 30, then Plan Options displays discounted prices at $200 and $0.00 excess",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ page }) => {
      const { departDate, returnDate } = dateRange(10);

      await page.getByLabel("Single Trip").check();
      await selectDestinationByAutocomplete(page, "Arg", "Argentina");

      await page.getByLabel("Departing").fill(departDate);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Add Promo Code" }).click();
      await page.getByLabel("Promo code").fill("WEBJET");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.getByLabel("Excess")).toHaveValue("200");
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$155.52");
      await expect(page.locator("#plan-essentials-price")).toHaveText("$116.64");
      await expect(page.locator("#plan-basic-price")).toHaveText("$85.54");

      await page.getByLabel("Excess").selectOption({ label: "$0.00" });
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$194.40");
    },
  );

  test(
    "When submitting a 10-day single trip by picking England from Popular Destinations at age 30, then Plan Options shows United Kingdom and Comprehensive $120.00 at $200 excess",
    { tag: ["@KAN-6", "@KAN-7"] },
    async ({ page }) => {
      const { departDate, returnDate } = dateRange(10);

      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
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
      await expect(page.locator("#plan-comprehensive-price")).toHaveText("$120.00");
    },
  );
});

test.describe("Saved quote pricing UI", () => {
  test(
    "When a signed-in user saves a 5-day Thailand Comprehensive quote at $200 excess, then confirmation, My quotes page, and retrieved quote show $72.00 with plan and excess disabled",
    { tag: ["@KAN-7"] },
    async ({ page }) => {
      const email = `pricing-ui-${randomUUID()}@example.test`;
      const registerResponse = await page.request.post("/api/auth/register", {
        data: {
          firstName: "Pricing",
          lastName: "Tester",
          email,
          password: "TestPassword123!",
        },
      });
      expect(registerResponse.status()).toBe(201);

      try {
        const { departDate, returnDate } = dateRange(5);

        await page.goto("/", { waitUntil: "networkidle" });
        await expect(page.getByRole("link", { name: "My quotes" })).toBeVisible();

        await page.getByLabel("Single Trip").check();
        await selectDestinationByAutocomplete(page, "Tha", "Thailand");
        await page.getByLabel("Departing").fill(departDate);
        await page.getByLabel("Returning").fill(returnDate);
        await page.getByLabel("Age of traveller").fill("30");
        await page.getByRole("button", { name: "Get my quote" }).click();

        await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
        await expect(page.getByLabel("Excess")).toHaveValue("200");
        await expect(page.locator("#plan-comprehensive-price")).toHaveText("$72.00");

        await page.getByRole("button", { name: "Select Comprehensive" }).click();
        await page.getByRole("button", { name: "Save quote" }).click();

        await expect(page.getByLabel("First name")).toHaveValue("Pricing");
        await expect(page.getByLabel("Last name")).toHaveValue("Tester");
        await expect(page.getByLabel("Email")).toHaveValue(email);
        await page.getByRole("button", { name: "Save quote" }).click();

        await expect(page.getByRole("status")).toHaveText("Your quote has been saved.");
        const reference = (await page.locator("#quote-reference").textContent())?.trim() ?? "";
        expect(reference).toMatch(/^FJ-\d{6}$/);
        await expect(page.locator("#saved-plan")).toHaveText("Comprehensive");
        await expect(page.locator("#saved-excess")).toHaveText("$200.00");
        await expect(page.locator("#saved-price")).toHaveText("$72.00");
        await expect(page.getByLabel("Excess")).toBeDisabled();
        await expect(page.locator("#plan-comprehensive-select")).toBeDisabled();
        await expect(page.locator("#plan-essentials-select")).toBeDisabled();
        await expect(page.locator("#plan-basic-select")).toBeDisabled();

        await page.getByRole("link", { name: "My quotes" }).click();
        await expect(page.getByRole("heading", { level: 1, name: "My quotes" })).toBeVisible();
        const quoteRow = page.getByRole("row", { name: new RegExp(reference) });
        await expect(quoteRow).toBeVisible();
        await expect(quoteRow.locator(".quote-destination")).toHaveText("Thailand");
        await expect(quoteRow.locator(".quote-plan")).toHaveText("Comprehensive ($200.00 excess)");
        await expect(quoteRow.locator(".quote-price")).toHaveText("$72.00");
        await expect(quoteRow.locator(".quote-status")).toHaveText("Saved");

        await page.getByRole("link", { name: "Retrieve a quote" }).click();
        await expect(page.getByRole("heading", { level: 1, name: "Retrieve a saved quote" })).toBeVisible();
        await page.getByLabel("Quote reference").fill(reference);
        await page.getByLabel("Email").fill(email);
        await page.getByRole("button", { name: "Retrieve quote" }).click();

        await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
        await expect(page.locator("#quote-reference")).toHaveText(reference);
        await expect(page.locator("#saved-price")).toHaveText("$72.00");
        await expect(page.locator("#plan-comprehensive-price")).toHaveText("$72.00");
        await expect(page.getByLabel("Excess")).toHaveValue("200");
        await expect(page.getByLabel("Excess")).toBeDisabled();
        await expect(page.locator("#plan-comprehensive-select")).toBeDisabled();
        await expect(page.locator("#plan-comprehensive-select")).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("#plan-essentials-select")).toBeDisabled();
        await expect(page.locator("#plan-basic-select")).toBeDisabled();
      } finally {
        await page.request.post("/api/auth/logout");
      }
    },
  );
});
