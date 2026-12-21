import { test } from "../fixtures/extend";
import { expect, type Page } from "@playwright/test";

function getTripDates(daysAhead = 7): { depart: string; returnDate: string } {
  const start = new Date();
  const depart = start.toISOString().slice(0, 10);
  start.setDate(start.getDate() + daysAhead);
  const returnDate = start.toISOString().slice(0, 10);
  return { depart, returnDate };
}

async function gotoQuoteHome(page: Page): Promise<void> {
  await page.goto("/");
  await page.waitForFunction(() => {
    const doc = (globalThis as { document?: { getElementById(id: string): object | null } }).document;
    const isHydrated = (id: string) => {
      const el = doc?.getElementById(id);
      return Boolean(el && Object.keys(el).some((key) => key.startsWith("__reactProps")));
    };
    return isHydrated("destination") && isHydrated("trip-type-single");
  });
}

test.describe("Popular Destinations Panel", () => {
  test.beforeEach(async ({ page }) => {
    await gotoQuoteHome(page);
  });

  test(
    "When clicking the empty Destination field on Single Trip, then the Popular Destinations panel opens with region columns and footer",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      await page.getByRole("combobox", { name: "Destination" }).click();

      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      await expect(panel).toBeVisible();

      const groups = panel.getByRole("group");
      await expect(groups).toHaveCount(4);
      await expect(groups.nth(0)).toHaveAccessibleName("Asia");
      await expect(groups.nth(1)).toHaveAccessibleName("Oceania");
      await expect(groups.nth(2)).toHaveAccessibleName("Europe");
      await expect(groups.nth(3)).toHaveAccessibleName("Americas");

      await expect(panel).toContainText("Not Sure?");
      await expect(panel.getByText("See region List")).toBeVisible();
    },
  );

  test(
    "When the Popular Destinations panel opens with seed data, then each region displays its destinations in order",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      await page.getByRole("combobox", { name: "Destination" }).click();

      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      await expect(panel).toBeVisible();

      await expect(panel.getByRole("group", { name: "Asia" }).getByRole("option")).toHaveText([
        "Indonesia",
        "Thailand",
        "Japan",
        "Vietnam",
        "Philippines",
        "Singapore",
        "China",
        "India",
        "Malaysia",
      ]);

      await expect(panel.getByRole("group", { name: "Oceania" }).getByRole("option")).toHaveText([
        "Australia",
        "Australia - Domestic Cruise",
        "New Zealand",
        "Fiji",
        "New Caledonia",
        "Vanuatu",
        "South West Pacific Cruise",
        "Papua New Guinea",
      ]);

      await expect(panel.getByRole("group", { name: "Europe" }).getByRole("option")).toHaveText([
        "England",
        "Italy",
        "Germany",
        "France",
        "Greece",
        "Spain",
        "Netherlands",
      ]);

      await expect(panel.getByRole("group", { name: "Americas" }).getByRole("option")).toHaveText([
        "United States of America",
        "Canada",
        "Mexico",
        "Brazil",
        "Peru",
        "Chile",
      ]);
    },
  );

  test(
    "When clicking Japan in the Popular Destinations panel, then the Destination field becomes Japan and the panel closes",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByRole("option", { name: "Japan", exact: true }).click();

      await expect(destination).toHaveValue("Japan");
      await expect(panel).toBeHidden();
    },
  );

  test(
    "When navigating the Popular Destinations panel with arrow keys and pressing Enter, then the highlighted destination populates the field and the panel closes",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.press("ArrowDown");
      await destination.press("ArrowDown");
      await destination.press("ArrowDown");
      await destination.press("ArrowUp");

      await expect(panel.getByRole("option", { name: "Thailand", exact: true })).toHaveAttribute("aria-selected", "true");

      await destination.press("Enter");

      await expect(destination).toHaveValue("Thailand");
      await expect(panel).toBeHidden();
    },
  );

  test(
    "When pressing Escape while the Popular Destinations panel is open, then the panel closes and the Destination value remains unchanged",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.press("Escape");

      await expect(panel).toBeHidden();
      await expect(destination).toHaveValue("");
    },
  );

  test(
    "When clicking outside while the Popular Destinations panel is open, then the panel closes and the Destination value remains unchanged",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await page.getByRole("heading", { level: 1, name: "Travel insurance for Australians" }).click();

      await expect(panel).toBeHidden();
      await expect(destination).toHaveValue("");
    },
  );

  test(
    "When clicking the Destination field after a popular destination is selected, then the Popular Destinations panel reopens",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");
      await expect(panel).toBeHidden();

      await destination.click();

      await expect(panel).toBeVisible();
      await expect(destination).toHaveValue("Japan");
    },
  );

  test(
    "When GET /api/popular-destinations fails with a 500 error, then no Popular Destinations panel opens and autocomplete still works",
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
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      const popularResponse = page.waitForResponse("**/api/popular-destinations");
      await destination.click();
      await popularResponse;

      await expect(popularPanel).toBeHidden();

      await destination.fill("Fij");
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );

  test(
    "When GET /api/popular-destinations returns an empty list, then no Popular Destinations panel opens and autocomplete still works",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.route("**/api/popular-destinations", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([]),
        }),
      );

      await page.getByLabel("Single Trip").check();
      const destination = page.getByLabel("Destination");
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      const popularResponse = page.waitForResponse("**/api/popular-destinations");
      await destination.click();
      await popularResponse;

      await expect(popularPanel).toBeHidden();

      await destination.fill("Fij");
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );
});

test.describe("Autocomplete Transition", () => {
  test.beforeEach(async ({ page }) => {
    await gotoQuoteHome(page);
  });

  test(
    "When typing into Destination while Popular Destinations is open, then Popular Destinations hides and autocomplete shows matching countries",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.pressSequentially("New Z");

      await expect(popularPanel).toBeHidden();
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "New Zealand", exact: true })).toBeVisible();
    },
  );

  test(
    "When clearing typed text in Destination back to empty, then autocomplete closes and Popular Destinations reappears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await destination.pressSequentially("New Z");
      await expect(suggestions).toBeVisible();
      await expect(popularPanel).toBeHidden();

      await destination.clear();

      await expect(suggestions).toBeHidden();
      await expect(popularPanel).toBeVisible();
    },
  );

  test(
    "When typing unmatched text after selecting a popular destination and submitting, then the destination validation error appears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();
      await popularPanel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.fill("Atlantis");

      const { depart, returnDate } = getTripDates();
      await page.getByLabel("Departing").fill(depart);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      const destinationError = page.locator("#destination-error");
      await expect(destinationError).toHaveAttribute("role", "alert");
      await expect(destinationError).toHaveText("Please choose a destination from the list");
      await expect(destination).toHaveAttribute("aria-invalid", "true");
      await expect(page).not.toHaveURL(/\/plan-options/);
    },
  );
});

test.describe("Region List", () => {
  test.beforeEach(async ({ page }) => {
    await gotoQuoteHome(page);
  });

  test(
    "When clicking See region List in the Popular Destinations footer, then the panel switches to a dropdown list of all available countries",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();

      await popularPanel.getByText("See region List").click();

      await expect(popularPanel).toBeHidden();
      const countryList = page.getByRole("listbox");
      await expect(countryList).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Australia", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "United Kingdom", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Argentina", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Iceland", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "South Africa", exact: true })).toBeVisible();
    },
  );
});

test.describe("Quote Forms Regression", () => {
  test.beforeEach(async ({ page }) => {
    await gotoQuoteHome(page);
  });

  test(
    "When selecting England from Popular Destinations on Annual Multitrip and submitting, then plan options displays United Kingdom",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Annual Multitrip").check();
      await expect(page.getByLabel("Max days per trip")).toBeVisible();

      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();
      await popularPanel.getByRole("option", { name: "England", exact: true }).click();
      await expect(destination).toHaveValue("England");

      const { depart } = getTripDates();
      await page.getByLabel("Departing").fill(depart);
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
    "When selecting Australia - Domestic Cruise from Popular Destinations on Single Trip and submitting, then plan options displays Australia - Domestic Cruise",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const popularPanel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(popularPanel).toBeVisible();
      await popularPanel.getByRole("option", { name: "Australia - Domestic Cruise", exact: true }).click();
      await expect(destination).toHaveValue("Australia - Domestic Cruise");

      const { depart, returnDate } = getTripDates();
      await page.getByLabel("Departing").fill(depart);
      await page.getByLabel("Returning").fill(returnDate);
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page).toHaveURL(/\/plan-options\?quote=/);
      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
      await expect(page.locator("#summary-destination")).toHaveText("Australia - Domestic Cruise");
    },
  );

  test(
    "When Inbound cover is selected, then Destination shows Australia inbound as disabled and read-only and does not open Popular Destinations",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Inbound").check();
      const destination = page.getByRole("textbox", { name: "Destination" });

      await expect(destination).toHaveValue("Australia inbound");
      await expect(destination).toBeDisabled();
      await expect(destination).toHaveAttribute("readonly");

      await destination.click({ force: true });

      await expect(page.getByRole("listbox", { name: "Popular destinations" })).toBeHidden();
    },
  );
});
