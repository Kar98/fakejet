import type { PlaywrightTestConfig } from "@playwright/test";
import { devices } from "@playwright/test";
import { config } from "dotenv";
import path from "path";
config();

/**
 * See https://playwright.dev/docs/test-configuration.
 */
const pw_config: PlaywrightTestConfig = {
  globalSetup: require.resolve(path.join(__dirname, "config", "global-setup")),
  maxFailures: 30,
  testDir: "./tests",
  /* Maximum time one test can run for. */
  timeout: 60000,
  expect: {
    /** Maximum time expect() should wait for the condition to be met. For example in `await expect(locator).toHaveText();` */
    timeout: 5000,
  },
  fullyParallel: false, // Nice to have, but hard to get it to work consistently
  workers: 5, // Lower this for a front end test, otherwise the processes will slow the PC to a crawl and cause timeout errors
  use: {
    actionTimeout: 10000,
    screenshot: "only-on-failure",
    headless: true,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
    // Potentially add other browsers here
  ],

  outputDir: "test-results/",
};

export default pw_config;
