import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

function isoDateOffset(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

const EXPECTED_POPULAR_BY_REGION: ReadonlyArray<{ region: string; destinations: string[] }> = [
  {
    region: "Asia",
    destinations: [
      "Indonesia",
      "Thailand",
      "Japan",
      "Vietnam",
      "Philippines",
      "Singapore",
      "China",
      "India",
      "Malaysia",
    ],
  },
  {
    region: "Oceania",
    destinations: [
      "Australia",
      "Australia - Domestic Cruise",
      "New Zealand",
      "Fiji",
      "New Caledonia",
      "Vanuatu",
      "South West Pacific Cruise",
      "Papua New Guinea",
    ],
  },
  {
    region: "Europe",
    destinations: ["England", "Italy", "Germany", "France", "Greece", "Spain", "Netherlands"],
  },
  {
    region: "Americas",
    destinations: ["United States of America", "Canada", "Mexico", "Brazil", "Peru", "Chile"],
  },
];

test.describe("Popular Destinations Panel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When clicking the empty Destination field on Single Trip, then the Popular Destinations panel opens with region columns and footer",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      await page.getByLabel("Destination").click();

      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      await expect(popularPanel).toBeVisible();

      const groups = popularPanel.getByRole("group");
      await expect(groups).toHaveCount(4);
      await expect(groups.nth(0)).toHaveAccessibleName("Asia");
      await expect(groups.nth(1)).toHaveAccessibleName("Oceania");
      await expect(groups.nth(2)).toHaveAccessibleName("Europe");
      await expect(groups.nth(3)).toHaveAccessibleName("Americas");
      await expect(popularPanel).toContainText("Not Sure? See region List");
    },
  );

  test(
    "When the Popular Destinations panel opens with seed data, then each region displays its destinations in order",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      await page.getByLabel("Destination").click();

      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      await expect(popularPanel).toBeVisible();

      for (const { region, destinations } of EXPECTED_POPULAR_BY_REGION) {
        const group = popularPanel.getByRole("group", { name: region });
        await expect(group).toBeVisible();
        await expect(group.getByRole("option")).toHaveText(destinations);
      }
    },
  );

  test(
    "When clicking Japan in the Popular Destinations panel, then Destination becomes Japan and the panel closes",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();

      await expect(destination).toHaveValue("Japan");
      await expect(popularPanel).toBeHidden();
    },
  );

  test(
    "When navigating the Popular Destinations panel with arrow keys and pressing Enter, then the selected destination populates the field",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.press("ArrowDown");
      await expect(popularPanel.getByRole("option", { name: "Indonesia", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      await destination.press("ArrowDown");
      await destination.press("ArrowDown");
      await destination.press("ArrowUp");
      await expect(popularPanel.getByRole("option", { name: "Thailand", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      await destination.press("Enter");

      await expect(destination).toHaveValue("Thailand");
      await expect(popularPanel).toBeHidden();
    },
  );

  test(
    "When pressing Escape while the Popular Destinations panel is open, then the panel closes without changing Destination",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.press("Escape");

      await expect(popularPanel).toBeHidden();
      await expect(destination).toHaveValue("Japan");
    },
  );

  test(
    "When clicking outside while the Popular Destinations panel is open, then the panel closes without changing Destination",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await page.getByRole("heading", { level: 1 }).click();

      await expect(popularPanel).toBeHidden();
      await expect(destination).toHaveValue("Japan");
    },
  );

  test(
    "When clicking the Destination field after a popular destination is selected, then the Popular Destinations panel reopens",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");
      await expect(popularPanel).toBeHidden();

      await destination.click();

      await expect(popularPanel).toBeVisible();
    },
  );

  test(
    "When GET /api/popular-destinations fails with 500, then no Popular Destinations panel opens and autocomplete still shows Fiji",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.route("**/api/popular-destinations", (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Internal Server Error" }),
        }),
      );

      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");

      const popularResponse = page.waitForResponse("**/api/popular-destinations");
      await destination.click();
      await popularResponse;

      await expect(page.getByRole("listbox", { name: "Popular destinations" })).toBeHidden();

      await destination.fill("Fij");
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );

  test(
    "When GET /api/popular-destinations returns an empty list, then no Popular Destinations panel opens and autocomplete still shows Fiji",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.route("**/api/popular-destinations", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "[]",
        }),
      );

      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");

      const popularResponse = page.waitForResponse("**/api/popular-destinations");
      await destination.click();
      await popularResponse;

      await expect(page.getByRole("listbox", { name: "Popular destinations" })).toBeHidden();

      await destination.fill("Fij");
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );
});

test.describe("Autocomplete Transition", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When typing New Z while Popular Destinations is open, then the panel hides and autocomplete shows New Zealand",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.fill("New Z");

      await expect(popularPanel).toBeHidden();
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "New Zealand", exact: true })).toBeVisible();
    },
  );

  test(
    "When clearing typed text in the Destination field back to empty, then autocomplete closes and Popular Destinations reappears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.fill("New Z");
      await expect(suggestions).toBeVisible();
      await expect(popularPanel).toBeHidden();

      await destination.fill("");

      await expect(suggestions).toBeHidden();
      await expect(popularPanel).toBeVisible();
    },
  );

  test(
    "When typing unmatched text after selecting a popular destination and submitting, then a destination validation error appears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.fill("NotARealCountry");
      await page.getByLabel("Departing").fill(isoDateOffset(0));
      await page.getByLabel("Returning").fill(isoDateOffset(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("alert")).toHaveText("Please choose a destination from the list");
      await expect(destination).toHaveAttribute("aria-invalid", "true");
    },
  );
});

test.describe("Quote Forms Regression", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When selecting England from Popular Destinations on Annual Multitrip and submitting, then Plan Options shows United Kingdom",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Annual Multitrip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "England", exact: true }).click();
      await expect(destination).toHaveValue("England");

      await page.getByLabel("Departing").fill(isoDateOffset(0));
      await page.getByLabel("Max days per trip").selectOption({ label: "30 days" });
      await page.getByLabel("Age of traveller").fill("35");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page).toHaveURL(/\/plan-options\?quote=/);
      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Annual Multitrip");
      await expect(page.locator("#summary-destination")).toHaveText("United Kingdom");
    },
  );

  test(
    "When selecting Australia - Domestic Cruise from Popular Destinations on Single Trip and submitting, then Plan Options shows Australia - Domestic Cruise",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await popularPanel.getByRole("option", { name: "Australia - Domestic Cruise", exact: true }).click();
      await expect(destination).toHaveValue("Australia - Domestic Cruise");

      await page.getByLabel("Departing").fill(isoDateOffset(0));
      await page.getByLabel("Returning").fill(isoDateOffset(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page).toHaveURL(/\/plan-options\?quote=/);
      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
      await expect(page.locator("#summary-destination")).toHaveText("Australia - Domestic Cruise");
    },
  );

  test(
    "When Inbound cover is selected, then Destination shows Australia inbound as disabled and read-only without opening Popular Destinations",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Inbound").check();
      const destination = page.getByLabel("Destination");

      await expect(destination).toHaveValue("Australia inbound");
      await expect(destination).toBeDisabled();
      await expect(destination).toHaveAttribute("readonly", "");

      await destination.click({ force: true });

      await expect(page.getByRole("listbox", { name: "Popular destinations" })).toBeHidden();
    },
  );
});
