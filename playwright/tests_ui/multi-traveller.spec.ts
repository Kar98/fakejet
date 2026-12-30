import { test } from "../fixtures/extend";
import { expect, type Page } from "@playwright/test";

const isoDate = (daysFromNow: number) => new Date(Date.now() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

const ageBoxes = (page: Page) => page.getByRole("group", { name: "Travellers" }).getByRole("textbox");
const addButton = (page: Page) => page.getByRole("button", { name: "Add traveller" });
const removeButton = (page: Page) => page.getByRole("button", { name: "Remove traveller" });

test.describe("Multiple travellers", { tag: ["@KAN-8"] }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  for (const tripType of ["Single Trip", "Annual Multitrip", "Inbound"]) {
    test(`When adding and removing travellers on ${tripType}, then there are 1 to 8 boxes and the last is removed`, async ({ page }) => {
      await page.getByLabel(tripType).check();
      await expect(ageBoxes(page)).toHaveCount(1);
      await expect(removeButton(page)).toBeHidden();

      await ageBoxes(page).first().fill("30");
      for (let n = 2; n <= 8; n++) {
        await addButton(page).click();
        await expect(ageBoxes(page)).toHaveCount(n);
        await expect(ageBoxes(page).last()).toHaveValue("");
        await ageBoxes(page).last().fill(String(30 + n));
      }
      await expect(addButton(page)).toBeDisabled();

      await removeButton(page).click();
      await expect(ageBoxes(page)).toHaveCount(7);
      await expect(ageBoxes(page).last()).toHaveValue("37");
      await expect(addButton(page)).toBeEnabled();

      for (let n = 6; n >= 1; n--) await removeButton(page).click();
      await expect(ageBoxes(page)).toHaveCount(1);
      await expect(ageBoxes(page).first()).toHaveValue("30");
      await expect(removeButton(page)).toBeHidden();
    });
  }

  test("When a traveller's age is blank, then no quote is given until it is filled in or removed", async ({ page }) => {
    await page.getByLabel("Inbound").check();
    await page.getByLabel("Departing").fill(isoDate(10));
    await page.getByLabel("Returning").fill(isoDate(19));
    await ageBoxes(page).first().fill("30");
    await addButton(page).click();
    await page.getByRole("button", { name: "Get my quote" }).click();

    await expect(page.locator("#traveller-age-error")).toHaveText("Please enter every traveller's age");
    await expect(ageBoxes(page).nth(1)).toHaveAttribute("aria-invalid", "true");
    await expect(ageBoxes(page).nth(0)).not.toHaveAttribute("aria-invalid", "true");

    await removeButton(page).click();
    await page.getByRole("button", { name: "Get my quote" }).click();
    await expect(page.locator("#summary-travellers")).toHaveText("1");
  });

  test("When saving and retrieving a quote for 3 travellers, then the number of travellers and price are shown", async ({ page }) => {
    await page.getByLabel("Inbound").check();
    await page.getByLabel("Departing").fill(isoDate(10));
    await page.getByLabel("Returning").fill(isoDate(19));
    await ageBoxes(page).first().fill("30");
    for (const age of ["10", "60"]) {
      await addButton(page).click();
      await ageBoxes(page).last().fill(age);
    }
    await page.getByRole("button", { name: "Get my quote" }).click();
    await expect(page.locator("#summary-travellers")).toHaveText("3");

    const price = await page.locator("#plan-comprehensive-price").innerText();
    await page.locator("#plan-comprehensive-select").click();
    await page.locator("#save-quote").click();
    await page.getByLabel("First name").fill("Multi");
    await page.getByLabel("Last name").fill("Traveller");
    await page.getByLabel("Email").fill("multi-traveller@example.test");
    await page.locator("#save-quote-submit").click();
    const reference = await page.locator("#quote-reference").innerText();

    await page.goto("/retrieve-quote", { waitUntil: "networkidle" });
    await page.getByLabel("Quote reference").fill(reference);
    await page.getByLabel("Email").fill("multi-traveller@example.test");
    await page.getByRole("button", { name: "Retrieve quote" }).click();
    await expect(page.locator("#summary-travellers")).toHaveText("3");
    await expect(page.locator("#saved-price")).toHaveText(price);
  });
});
