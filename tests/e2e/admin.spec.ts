import { expect, test, type Page } from "@playwright/test";
import { visible } from "./helpers";

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.fill("input[name=email]", email!);
  await page.fill("input[name=password]", password!);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/admin$/);
}

test("admin requires sign-in and has no sign-up", async ({ page }) => {
  await page.goto("/admin/artworks");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("link", { name: /sign up|register|create account/i })).toHaveCount(0);
  // unknown admin URLs reveal nothing: signed-out visitors land on the sign-in form
  await page.goto("/admin/signup");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.locator("input[name=password]")).toHaveCount(1);
  await expect(page.locator("input[name=confirm]")).toHaveCount(0);
});

test.describe("signed in", () => {
  test.skip(!email || !password, "set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (see TESTING.md)");
  // tests here change content; run them one after another
  test.describe.configure({ mode: "serial" });

  test("wrong password gets a generic error and keeps the e-mail", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("input[name=email]", email!);
    await page.fill("input[name=password]", "definitely-Wrong-1");
    await page.click("button[type=submit]");
    await expect(page.locator("form [role=alert]")).toContainText(/e-mail or password/i);
    await expect(page.locator("input[name=email]")).toHaveValue(email!);
  });

  test("artwork: create draft, refuse publish without image, delete", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await signIn(page);
    await page.goto("/admin/artworks/new");
    await page.fill("input[name=title]", "E2E darbs");
    await page.getByRole("button", { name: "Create draft" }).click();
    await page.waitForURL(/\/admin\/artworks\/[0-9a-f-]{36}$/);
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Add at least one image before publishing.")).toBeVisible();
    await page.getByRole("button", { name: "Delete artwork" }).click();
    await page.waitForURL(/\/admin\/artworks$/);
    await expect(visible(page, "a").filter({ hasText: "E2E darbs" })).toHaveCount(0);
  });

  test("journal: draft → publish → visible publicly → delete", async ({ page, context }) => {
    page.on("dialog", (d) => d.accept());
    await signIn(page);
    await page.goto("/admin/journal/new");
    await page.fill("input[name=title]", `E2E stāsts ${Date.now()}`); // fresh slug every run
    await page.getByRole("button", { name: "Create draft" }).click();
    await page.waitForURL(/\/admin\/journal\/[0-9a-f-]{36}$/);
    await page.locator(".ProseMirror").first().click();
    await page.keyboard.type("Teksts no automātiskā testa.");
    await expect(page.getByText(/Autosaved \d/)).toBeVisible({ timeout: 15_000 });
    const slug = await page.inputValue("input.font-mono");

    const pub = await context.newPage();
    expect((await pub.goto(`/zurnals/${slug}`))?.status()).toBe(404); // drafts are private

    await page.selectOption("select", "published");
    await page.getByRole("button", { name: /Save & update site/ }).click();
    await expect(page.getByText(/^Saved \d/)).toBeVisible({ timeout: 15_000 });
    await pub.goto(`/zurnals/${slug}`);
    await expect(visible(pub, ".prose-journal")).toContainText("Teksts no automātiskā testa.");

    await page.getByRole("button", { name: "Delete post" }).click();
    await page.waitForURL(/\/admin\/journal$/);
  });

  test("every admin screen loads", async ({ page }) => {
    test.slow(); // first visit compiles each route under `next dev`
    await signIn(page);
    for (const [path, h] of [
      ["/admin/artworks", "Artworks"],
      ["/admin/journal", "Journal"],
      ["/admin/media", "Media library"],
      ["/admin/messages", "Messages"],
      ["/admin/taxonomy", "Categories & collections"],
      ["/admin/settings", "Site content"],
      ["/admin/translations", "UI translations"],
      ["/admin/security", "Security"],
    ]) {
      await page.goto(path);
      await expect(visible(page, "h1").first(), path).toHaveText(h);
    }
  });
});
