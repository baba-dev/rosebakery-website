import { test, expect } from "@playwright/test";
import { placeholderFields } from "../../src/content/home";
const perLocale = placeholderFields().length / 2;
for (const [locale, path] of [
  ["en", "/"],
  ["ar", "/ar/"],
] as const)
  test(`?review on ${locale} outlines every content id and lists the checklist`, async ({
    page,
  }) => {
    await page.goto(`${path}?review`);
    await expect(page.locator("html")).toHaveClass(/review-on/, {
      timeout: 8000,
    });
    await expect(page.locator("[data-review-panel] li")).toHaveCount(perLocale);
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("[data-content-id]")]
        .filter(
          (el) =>
            !getComputedStyle(el, "::before").content.includes(
              el.dataset.contentId!,
            ),
        )
        .map((el) => el.dataset.contentId),
    );
    expect(bad).toEqual([]);
  });
test("every placeholder id has an element to jump to", async ({ page }) => {
  await page.goto("/?review");
  await expect(page.locator("[data-review-panel] li")).toHaveCount(perLocale, {
    timeout: 8000,
  });
  const missing = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "[data-review-panel] [data-jump]",
      ),
    ]
      .map((b) => b.dataset.jump!)
      .filter((id) => !document.querySelector(`[data-content-id="${id}"]`)),
  );
  expect(missing).toEqual([]);
});
test("without ?review there is no panel and no outline mode", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-review-panel]")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/review-on/);
});
test("review mode works in the css tier too", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/?review");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "css",
  );
  await expect(page.locator("[data-review-panel] li")).toHaveCount(perLocale, {
    timeout: 8000,
  });
  await context.close();
});
