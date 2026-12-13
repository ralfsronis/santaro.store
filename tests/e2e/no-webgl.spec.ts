import { expect, test } from "@playwright/test";

// WebGL switched off in the browser: the home page must still be fully usable.
test.use({ launchOptions: { args: ["--disable-3d-apis"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) } });

test("still image and labels give full access without WebGL", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("picture img[src*='/stage/poster']")).toBeVisible();
  await page.getByRole("navigation", { name: "Galvenās sadaļas" }).getByRole("link", { name: /Galerija/ }).click();
  await expect(page).toHaveURL(/\/galerija$/);
});
