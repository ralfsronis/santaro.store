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
  ] as const) {
    test(`direct URL ${path} renders`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", path.startsWith("/en") ? "en" : "lv");
      if (h1) await expect(visible(page, "h1").first()).toHaveText(h1);
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
  }

  test("unknown page is a 404", async ({ page }) => {
    const res = await page.goto("/nav-tadas-lapas");
    expect(res?.status()).toBe(404);
  });

  test("language switch keeps the section and is remembered", async ({ page, context }) => {
    await page.goto("/galerija");
    await page.getByRole("link", { name: /Valoda|Language/ }).first().click();
    await expect(page).toHaveURL(/\/en\/gallery$/);
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name.includes("locale"))?.value).toBe("en");
  });

  test("hreflang alternates are present", async ({ page }) => {
    await page.goto("/galerija");
    await expect(page.locator('link[rel=alternate][hreflang=lv]')).toHaveCount(1);
    await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveCount(1);
    await expect(page.locator('link[rel=alternate][hreflang=x-default]')).toHaveCount(1);
  });
});

test.describe("home", () => {
  test("cherry links lead to sections and back returns home", async ({ page }) => {
    test.slow(); // software WebGL in CI makes the camera transition slow
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Galvenās sadaļas" });
    // the labels follow the bobbing cherries every frame, so activate them like a keyboard user
    const open = async (name: RegExp) => {
      await nav.getByRole("link", { name }).focus();
      await page.keyboard.press("Enter");
    };
    await open(/Galerija/);
    await expect(page).toHaveURL(/\/galerija$/, { timeout: 15_000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await open(/Par mani/);
    await expect(page).toHaveURL(/\/par-mani$/, { timeout: 15_000 });
  });

  test("skip link and menu are keyboard reachable", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is a desktop concern");
    await page.goto("/galerija");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Pāriet uz saturu" })).toBeFocused();
  });
});
