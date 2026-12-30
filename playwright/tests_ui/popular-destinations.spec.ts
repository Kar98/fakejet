import { test } from "../fixtures/extend";
import { expect } from "@playwright/test";

function offsetDate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

test.describe("Popular destinations panel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When clicking the empty Destination field on Single Trip, then the Popular Destinations panel opens with region columns and footer",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await expect(destination).toHaveValue("");
      await destination.click();

      await expect(panel).toBeVisible();
      await expect(panel.getByRole("group")).toHaveCount(4);
      await expect(panel.getByRole("group", { name: "Asia" })).toBeVisible();
      await expect(panel.getByRole("group", { name: "Oceania" })).toBeVisible();
      await expect(panel.getByRole("group", { name: "Europe" })).toBeVisible();
      await expect(panel.getByRole("group", { name: "Americas" })).toBeVisible();
      await expect(panel).toContainText("Not Sure? See region list");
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
    "When navigating the Popular Destinations panel with arrow keys and pressing Enter, then that destination populates the field and the panel closes",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.press("ArrowDown");
      await expect(panel.getByRole("option", { name: "Indonesia", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await destination.press("ArrowDown");
      await expect(panel.getByRole("option", { name: "Thailand", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await destination.press("ArrowRight");
      await expect(panel.getByRole("option", { name: "Japan", exact: true })).toHaveAttribute("aria-selected", "true");
      await destination.press("ArrowUp");
      await expect(panel.getByRole("option", { name: "Thailand", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await destination.press("Enter");

      await expect(destination).toHaveValue("Thailand");
      await expect(panel).toBeHidden();
    },
  );

  test(
    "When pressing Escape while the Popular Destinations panel is open, then the panel closes and the Destination field remains unchanged",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.press("ArrowDown");
      await destination.press("Escape");

      await expect(panel).toBeHidden();
      await expect(destination).toHaveValue("");
    },
  );

  test(
    "When clicking outside while the Popular Destinations panel is open, then the panel closes and the Destination field remains unchanged",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.click();
      await expect(panel).toBeVisible();

      await page.getByRole("heading", { level: 1, name: "Travel insurance for Australians" }).click();

      await expect(panel).toBeHidden();
      await expect(destination).toHaveValue("Japan");
    },
  );

  test(
    "When clicking the Destination field after a popular destination is selected, then the Popular Destinations panel reopens",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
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
    "When popular destinations API returns 500, then no Popular Destinations panel opens and autocomplete still shows Fiji",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.route("**/api/popular-destinations", (route) =>
        route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "Internal Server Error" }),
        }),
      );

      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const popularResponse = page.waitForResponse("**/api/popular-destinations");

      await destination.click();
      await popularResponse;
      await expect(panel).toBeHidden();

      await destination.fill("Fij");
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );

  test(
    "When popular destinations API returns an empty list, then no Popular Destinations panel opens and autocomplete still shows Fiji",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.route("**/api/popular-destinations", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([]),
        }),
      );

      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const popularResponse = page.waitForResponse("**/api/popular-destinations");

      await destination.click();
      await popularResponse;
      await expect(panel).toBeHidden();

      await destination.fill("Fij");
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "Fiji", exact: true })).toBeVisible();
    },
  );
});

test.describe("Autocomplete transition", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When typing New Z while Popular Destinations is open, then the panel hides and autocomplete shows New Zealand",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.fill("New Z");

      await expect(panel).toBeHidden();
      await expect(suggestions).toBeVisible();
      await expect(suggestions.getByRole("option", { name: "New Zealand", exact: true })).toBeVisible();
    },
  );

  test(
    "When clearing typed text in the Destination field back to empty, then autocomplete closes and Popular Destinations reappears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });
      const suggestions = page.getByRole("listbox", { name: "Destination suggestions" });

      await destination.click();
      await expect(panel).toBeVisible();

      await destination.fill("New Z");
      await expect(suggestions).toBeVisible();
      await expect(panel).toBeHidden();

      await destination.clear();

      await expect(suggestions).toBeHidden();
      await expect(panel).toBeVisible();
    },
  );

  test(
    "When replacing a selected popular destination with unmatched text and submitting, then a destination validation error appears",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("option", { name: "Japan", exact: true }).click();
      await expect(destination).toHaveValue("Japan");

      await destination.fill("Atlantis");
      await page.getByLabel("Departing").fill(offsetDate(0));
      await page.getByLabel("Returning").fill(offsetDate(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.locator("#destination-error")).toHaveText("Please choose a destination from the list");
      await expect(destination).toHaveAttribute("aria-invalid", "true");
    },
  );
});

test.describe("Region list", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When clicking See region List in the Popular Destinations footer, then the panel switches to a dropdown list of all available countries",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();

      await panel.getByText("See region List").click();

      await expect(panel).toBeHidden();
      const countryList = page.getByRole("listbox");
      await expect(countryList).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Argentina", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "Iceland", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "South Africa", exact: true })).toBeVisible();
      await expect(countryList.getByRole("option", { name: "United Kingdom", exact: true })).toBeVisible();
      expect(await countryList.getByRole("option").count()).toBeGreaterThanOrEqual(69);
    },
  );
});

test.describe("Quote forms regression", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test(
    "When selecting England from Popular Destinations on Annual Multitrip and submitting, then plan options show United Kingdom as the destination",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Annual Multitrip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("option", { name: "England", exact: true }).click();
      await expect(destination).toHaveValue("England");

      await page.getByLabel("Departing").fill(offsetDate(0));
      await page.getByLabel("Max days per trip").selectOption({ label: "30 days" });
      await page.getByLabel("Age of traveller").fill("35");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Annual Multitrip");
      await expect(page.locator("#summary-destination")).toHaveText("United Kingdom");
    },
  );

  test(
    "When selecting Australia - Domestic Cruise from Popular Destinations on Single Trip and submitting, then plan options show Australia - Domestic Cruise as the destination",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Single Trip").check();
      const destination = page.getByRole("combobox", { name: "Destination" });
      const panel = page.getByRole("listbox", { name: "Popular destinations" });

      await destination.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("option", { name: "Australia - Domestic Cruise", exact: true }).click();
      await expect(destination).toHaveValue("Australia - Domestic Cruise");

      await page.getByLabel("Departing").fill(offsetDate(0));
      await page.getByLabel("Returning").fill(offsetDate(7));
      await page.getByLabel("Age of traveller").fill("30");

      await page.getByRole("button", { name: "Get my quote" }).click();

      await expect(page.getByRole("heading", { level: 1, name: "Your plan options" })).toBeVisible();
      await expect(page.locator("#summary-trip-type")).toHaveText("Single Trip");
      await expect(page.locator("#summary-destination")).toHaveText("Australia - Domestic Cruise");
    },
  );

  test(
    "When Inbound cover is selected, then Destination is disabled and read-only with Australia inbound and clicking it does not open Popular Destinations",
    { tag: ["@KAN-4"] },
    async ({ page }) => {
      await page.getByLabel("Inbound").check();
      const destination = page.getByLabel("Destination");

      await expect(destination).toHaveValue("Australia inbound");
      await expect(destination).toBeDisabled();
      await expect(destination).toHaveJSProperty("readOnly", true);

      await destination.click({ force: true });
      await expect(page.getByRole("listbox", { name: "Popular destinations" })).toBeHidden();
    },
  );
});
