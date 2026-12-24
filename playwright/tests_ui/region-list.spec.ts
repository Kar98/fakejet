import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

function offsetDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

test.describe("See region list dropdown", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When See region list is clicked on Single Trip, then Popular Destinations closes and all 69 countries are listed alphabetically",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const countryList = page.getByRole("listbox", { name: "Destination suggestions" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      await panel.getByRole("button", { name: "See region list", exact: true }).click();

      await expect(panel).toBeHidden();
      await expect(countryList).toBeVisible();

      const options = countryList.getByRole("option");
      await expect(options).toHaveCount(69);

      const names = await options.allTextContents();
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));

      await expect(countryList.getByRole("option", { name: "Argentina", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Iceland", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "South Africa", exact: true })).toBeVisible();
    },
  );

  test(
    "When See region list is clicked on Annual Multitrip, then Popular Destinations closes and all 69 countries are sorted alphabetically from Argentina to Vietnam",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await expect(async () => {
        await page.getByLabel("Single Trip").check();
        await page.getByLabel("Annual Multitrip").check();
        await expect(page.getByLabel("Max days per trip")).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const countryList = page.getByRole("listbox", { name: "Destination suggestions" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      await panel.getByRole("button", { name: "See region list", exact: true }).click();

      await expect(panel).toBeHidden();
      await expect(countryList).toBeVisible();

      const options = countryList.getByRole("option");
      await expect(options).toHaveCount(69);

      const names = await options.allTextContents();
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
      expect(names[0]).toBe("Argentina");
      expect(names.at(-1)).toBe("Vietnam");
    },
  );

  test(
    "When Iceland is clicked in the all-countries dropdown opened via See region list, then Destination becomes Iceland and the dropdown closes",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const countryList = page.getByRole("listbox", { name: "Destination suggestions" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      await panel.getByRole("button", { name: "See region list", exact: true }).click();
      await expect(countryList).toBeVisible();

      await countryList.getByRole("option", { name: "Iceland", exact: true }).click();

      await expect(destination).toHaveValue("Iceland");
      await expect(countryList).toBeHidden();
    },
  );

  test(
    "When Iceland is selected from the all-countries dropdown and a valid Single Trip quote is submitted, then the plan options page shows Iceland as the destination",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const countryList = page.getByRole("listbox", { name: "Destination suggestions" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      await panel.getByRole("button", { name: "See region list", exact: true }).click();
      await expect(countryList).toBeVisible();

      await countryList.getByRole("option", { name: "Iceland", exact: true }).click();
      await expect(destination).toHaveValue("Iceland");

      await page.getByLabel("Departing").fill(offsetDate(0));
      await page.getByLabel("Returning").fill(offsetDate(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page).toHaveURL(/\/plan-options\?quote=/);
      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
      await expect(page.locator("#summary-destination")).toHaveText("Iceland");
    },
  );

  test(
    "When Japan is selected, Popular Destinations is reopened, See region list is clicked, and Argentina is selected, then Destination becomes Argentina and the dropdown closes",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const countryList = page.getByRole("listbox", { name: "Destination suggestions" });

      await expect(async () => {
        await destination.click();
        await expect(panel).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 15000 });

      await panel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");
      await expect(panel).toBeHidden();

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list", exact: true }).click();
      await expect(panel).toBeHidden();
      await expect(countryList).toBeVisible();

      await countryList.getByRole("option", { name: "Argentina", exact: true }).click();

      await expect(destination).toHaveValue("Argentina");
      await expect(countryList).toBeHidden();
    },
  );
});
