import { expect, test } from "@playwright/test";

// WebGL switched off in the browser: the home page falls back to a CSS lens and stays fully usable.
test.use({ launchOptions: { args: ["--disable-3d-apis"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) } });

test("CSS lens and dive work without WebGL", async ({ page }) => {
  await page.goto("/");
  const world = page.locator("canvas.lens-world");
  await expect(world).toHaveAttribute("data-mode", "lens");
  await expect(page.locator("canvas")).toHaveCount(1); // no three.js canvas
  await page.getByRole("button", { name: /Ienirt/ }).click();
  await expect(world).toHaveAttribute("data-mode", "full");
  await page.getByRole("link", { name: /^Galerija/ }).last().click();
  await expect(page).toHaveURL(/\/galerija\/?$/);
});
