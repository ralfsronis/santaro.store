import { expect, test } from "@playwright/test";

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("content is visible without scroll animations", async ({ page }) => {
    await page.goto("/par-mani");
    const all = await page.locator("[data-reveal]").count();
    await expect(page.locator("[data-reveal][data-revealed]")).toHaveCount(all);
  });
});

test("narrowest supported width (320px) has no sideways scroll", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const path of ["/", "/en", "/galerija", "/par-mani", "/en/about", "/zurnals", "/galerija/blue-bull"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(321);
    // nothing visible may stick out either (an ancestor with overflow: clip would hide that from scrollWidth)
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll("main h1, main h2, main p, a[data-cherry]")]
        .filter((el) => el.checkVisibility() && el.getBoundingClientRect().right > innerWidth + 1)
        .map((el) => el.textContent?.slice(0, 40)),
    );
    expect(clipped, path).toEqual([]);
  }
  await ctx.close();
});
