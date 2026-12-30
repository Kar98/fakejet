import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

function offsetDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

test.describe("See region list", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When See region list is clicked on Single Trip, then Popular Destinations hides and the dropdown lists all 70 countries alphabetically",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list" }).click();

      await expect(panel).toBeHidden();
      await expect(suggestions).toBeVisible();

      const options = suggestions.getByRole("option");
      await expect(options).toHaveCount(70);

      const names = await options.allTextContents();
      expect(names).toEqual([...names].sort());
      await expect(suggestions.getByRole("option", { name: "Argentina", exact: true })).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Iceland", exact: true })).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "South Africa", exact: true })).toBeVisible();
    },
  );

  test(
    "When See region list is clicked on Annual Multitrip, then Popular Destinations hides and the Destination dropdown lists all 70 countries alphabetically",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await page.getByLabel("Annual Multitrip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list" }).click();

      await expect(panel).toBeHidden();
      await expect(suggestions).toBeVisible();

      const options = suggestions.getByRole("option");
      await expect(options).toHaveCount(70);

      const names = await options.allTextContents();
      expect(names).toEqual([...names].sort());
    },
  );

  test(
    "When a country is clicked from the all-countries dropdown opened via See region list, then the Destination field displays that country and the dropdown closes",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list" }).click();
      await expect(suggestions).toBeVisible();

      await suggestions.getByRole("option", { name: "South Africa", exact: true }).click();

      await expect(destination).toHaveValue("South Africa");
      await expect(suggestions).toBeHidden();
      await expect(panel).toBeHidden();
    },
  );

  test(
    "When Argentina is chosen from the See region list dropdown and the Single Trip form is submitted with valid details, then plan options display Argentina as the destination",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list" }).click();
      await expect(suggestions).toBeVisible();

      await suggestions.getByRole("option", { name: "Argentina", exact: true }).click();
      await expect(destination).toHaveValue("Argentina");

      await page.getByLabel("Departing").fill(offsetDate(0));
      await page.getByLabel("Returning").fill(offsetDate(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
      await expect(page.locator("#summary-destination")).toHaveText("Argentina");
    },
  );

  test(
    "When Ice is typed into the Destination field while the all-countries dropdown is open, then the dropdown updates to display only Iceland",
    { tag: ["@KAN-5"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("button", { name: "See region list" }).click();
      await expect(panel).toBeHidden();
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option")).toHaveCount(70);

      await destination.fill("Ice");

      await expect(panel).toBeHidden();
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option")).toHaveText(["Iceland"]);
    },
  );
});
