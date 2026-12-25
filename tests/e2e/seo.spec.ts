import { expect, test } from "@playwright/test";

test("robots allows crawling and points to the sitemap", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toMatch(/Allow: \//);
  expect(body).toMatch(/Sitemap: /);
});

test("sitemap lists both languages", async ({ request }) => {
  const body = await (await request.get("/sitemap.xml")).text();
  expect(body).toContain("/galerija");
  expect(body).toContain("/en/gallery");
  expect(body).toContain('hreflang="en"');
});

test("home has Person schema and an OG image", async ({ page }) => {
  await page.goto("/");
  expect((await page.locator('script[type="application/ld+json"]').allTextContents()).join(" ")).toContain('"Person"');
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /\S/);
});
