import type { PlaywrightTestConfig } from "@playwright/test";
import { devices } from "@playwright/test";
import { config } from "dotenv";
import path from "path";
import { getEnvUrls } from "./config/global-setup";
// Load playwright/.env whatever folder Playwright is started from (e.g. the VS Code extension uses the repo root)
config({ path: path.join(__dirname, ".env") });

// Don't throw here: editor tools (e.g. the VS Code Playwright extension) load this file without PW_ENV.
// A test run without PW_ENV is still stopped by the check in config/global-setup.ts.
const baseURL = process.env.PW_ENV ? getEnvUrls(process.env.PW_ENV).page : undefined;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
const pw_config: PlaywrightTestConfig = {
  globalSetup: require.resolve(path.join(__dirname, "config", "global-setup")),
  maxFailures: 30,
  /* Maximum time one test can run for. */
  timeout: 60000,
  expect: {
    /** Maximum time expect() should wait for the condition to be met. For example in `await expect(locator).toHaveText();` */
    timeout: 5000,
  },
  fullyParallel: false, // Nice to have, but hard to get it to work consistently
  workers: 5, // Lower this for a front end test, otherwise the processes will slow the PC to a crawl and cause timeout errors
  use: {
    baseURL,
    actionTimeout: 10000,
    screenshot: "only-on-failure",
    headless: true,
  },
  projects: [
    {
      name: "api",
      testDir: "./tests_api",
      // API tests don't need a browser
    },
    {
      name: "chromium",
      testDir: "./tests_ui",
      use: {
        ...devices["Desktop Chrome"],
      },
    },
    // Potentially add other browsers here
  ],

  outputDir: "test-results/",
};

export default pw_config;
