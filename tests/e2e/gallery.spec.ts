import { expect, test } from "@playwright/test";
import { visible } from "./helpers";

test("filters update the URL and the list", async ({ page }) => {
  await page.goto("/galerija?skats=grid");
  const items = visible(page, "main ul li a[href*='/galerija/']");
  await expect(items.first()).toBeVisible(); // the grid streams in after the shell
  const all = await items.count();
  expect(all).toBeGreaterThan(5);
  await page.getByRole("button", { name: "Auto", exact: true }).click();
  await expect(page).toHaveURL(/virsma=cars/);
  await expect.poll(() => items.count()).toBeLessThan(all);
  await page.getByRole("button", { name: "Visi", exact: true }).first().click();
  await expect.poll(() => items.count()).toBe(all);
});

test("lightbox opens, navigates with keys and closes with Escape", async ({ page, isMobile }) => {
  await page.goto("/galerija?skats=grid", { waitUntil: "networkidle" }); // hydrated, so the tap opens the dialog
  await visible(page, "button[aria-label^='Atvērt pilnekrānā']").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const first = await dialog.getAttribute("aria-label");
  if (!isMobile) {
    await page.keyboard.press("ArrowRight");
    await expect(dialog).not.toHaveAttribute("aria-label", first ?? "");
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("artwork page has VisualArtwork data and only real fields", async ({ page }) => {
  await page.goto("/galerija/blue-bull");
  await expect(visible(page, "h1").first()).toBeVisible();
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.join(" ")).toContain('"VisualArtwork"');
  // no empty placeholders such as "—" or "undefined" in the details list
  await expect(page.locator("main dd", { hasText: /^(—|undefined|null)?$/ })).toHaveCount(0);
});
