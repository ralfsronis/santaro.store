import { defineConfig, devices } from "@playwright/test";

/**
 * E2E suite. By default it starts `next dev`; set E2E_BASE_URL to test a running
 * deployment instead. Admin and form-submission specs need a Supabase project and
 * skip themselves unless E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (and E2E_SUPABASE=1) are set.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const chromium = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? "github" : "list",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: { baseURL, trace: "off", screenshot: "only-on-failure", ...chromium },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, ...chromium } },
    { name: "mobile", use: { ...devices["Pixel 7"], ...chromium }, testIgnore: /admin\.spec/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
