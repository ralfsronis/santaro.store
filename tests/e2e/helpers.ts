import type { Page } from "@playwright/test";

/** React <Activity> keeps the previous page mounted (hidden), so scope lookups to what's visible. */
export const visible = (page: Page, selector: string) => page.locator(`${selector}:visible`);

export async function noHorizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}
