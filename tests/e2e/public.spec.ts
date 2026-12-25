import { expect, test } from "@playwright/test";
import { noHorizontalOverflow, visible } from "./helpers";

test.describe("routing & i18n", () => {
  for (const [path, h1] of [
    ["/", null],
    ["/galerija", /Galerija/],
    ["/par-mani", null],
    ["/zurnals", /Žurnāls/],
    ["/en/gallery", /Gallery/],
    ["/en/about", null],
    ["/en/journal", /Journal/],
    ["/galerija/blue-bull", null],
    ["/en/gallery/blue-bull", null],
  ] as const) {
    test(`direct URL ${path} renders`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", path.startsWith("/en") ? "en" : "lv");
      if (h1) await expect(visible(page, "h1").first()).toHaveText(h1);
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
  }

  test("unknown page and unknown artwork are 404", async ({ page }) => {
    expect((await page.goto("/nav-tadas-lapas"))?.status()).toBe(404);
    expect((await page.goto("/galerija/nav-tada-darba"))?.status()).toBe(404);
  });

  test("language switch keeps the section", async ({ page }) => {
    await page.goto("/galerija");
    await page.getByRole("link", { name: /Valoda|Language/ }).first().click();
    await expect(page).toHaveURL(/\/en\/gallery\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("hreflang alternates are present", async ({ page }) => {
    await page.goto("/galerija");
    await expect(page.locator('link[rel=alternate][hreflang=lv]')).toHaveCount(1);
    await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveCount(1);
    await expect(page.locator('link[rel=alternate][hreflang=x-default]')).toHaveCount(1);
  });
});

test.describe("home", () => {
  test("lens hero: dive reveals the wall and the way on, back returns", async ({ page }) => {
    test.slow(); // software WebGL in CI is slow
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Killa Rary" })).toBeAttached();
    await page.getByRole("button", { name: /Ienirt/ }).click();
    const gallery = page.getByRole("link", { name: /^Galerija/ }).last();
    await expect(gallery).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Tagad redzi.")).toBeVisible();
    await page.getByRole("button", { name: "Atpakaļ pie ķirša" }).click();
    await expect(page.getByRole("button", { name: /Ienirt/ })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Ienirt/ }).click();
    await page.getByRole("link", { name: /^Galerija/ }).last().click();
    await expect(page).toHaveURL(/\/galerija\/?$/, { timeout: 15_000 });
  });

  test("world picker swaps what the lens shows", async ({ page }) => {
    await page.goto("/en");
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(3);
    await expect(radios.first()).toBeChecked();
    await page.locator("label[title]").nth(1).click();
    await expect(radios.nth(1)).toBeChecked();
    await expect(page.getByRole("group")).toContainText("BMW E30");
  });

  test("skip link and menu are keyboard reachable", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is a desktop concern");
    await page.goto("/galerija");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Pāriet uz saturu" })).toBeFocused();
  });
});
