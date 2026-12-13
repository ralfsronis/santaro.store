import { expect, test } from "@playwright/test";
import { visible } from "./helpers";

test("client validation explains every problem", async ({ page }) => {
  await page.goto("/par-mani#commission");
  const form = visible(page, "#commission form");
  await form.locator("button[type=submit]").click();
  // name, e-mail, project type, message, consent
  await expect(form.locator("[role=alert]")).toHaveCount(5);
  await expect(form.locator("input[name=name]")).toHaveAttribute("aria-invalid", "true");
});

test("artwork link pre-fills the form", async ({ page }) => {
  await page.goto("/par-mani?darbs=blue-bull#commission");
  await expect(visible(page, "#commission form").getByText("Zilais bullis")).toBeVisible();
});

// Real submissions count against the 5-per-hour-per-IP limit, so they run in one project only.
test("submission is stored", async ({ page, isMobile }) => {
  test.skip(!process.env.E2E_SUPABASE || isMobile, "needs a Supabase project (set E2E_SUPABASE=1); desktop only");
  await page.goto("/par-mani#commission");
  const form = visible(page, "#commission form");
  await form.locator("input[name=name]").fill("E2E Test");
  await form.locator("input[name=email]").fill("e2e@example.com");
  await form.getByText("Cits", { exact: true }).click();
  await form.locator("textarea[name=message]").fill("Automated test message — safe to delete.");
  await form.locator("input[name=consent]").check();
  await page.waitForTimeout(2700); // the time trap rejects instant submissions
  await form.locator("button[type=submit]").click();
  await expect(page.getByRole("status").filter({ hasText: /Nosūtīts|Sent/ })).toBeVisible({ timeout: 15_000 });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("a message is still delivered (flagged unverified, never silently dropped)", async ({ page, isMobile }) => {
    test.skip(!process.env.E2E_SUPABASE || isMobile, "needs a Supabase project (set E2E_SUPABASE=1); desktop only");
    await page.goto("/par-mani");
    const form = page.locator("#commission form");
    await form.locator("input[name=name]").fill("E2E No-JS");
    await form.locator("input[name=email]").fill("e2e-nojs@example.com");
    await form.locator("input[name=projectType][value=other]").check({ force: true });
    await form.locator("textarea[name=message]").fill("Automated no-JS test message — safe to delete.");
    await form.locator("input[name=consent]").check({ force: true });
    await form.locator("input[name=email]").press("Enter");
    await expect(page.getByRole("status").filter({ hasText: /Nosūtīts/ })).toBeVisible({ timeout: 15_000 });
  });
});
