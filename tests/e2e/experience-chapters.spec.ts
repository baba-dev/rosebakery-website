import { test, expect, type Page } from "@playwright/test";
test.beforeEach(({ browserName }) => {
  test.skip(
    browserName !== "chromium",
    "full tier needs WebGL, which the CI Firefox and WebKit runners lack; the DOM-tier fallback is covered by experience-boot",
  );
});
const forceFull = `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});`;
async function boot(page: Page) {
  await page.addInitScript(forceFull);
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "full",
    { timeout: 12000 },
  );
  await expect(page.locator("[data-preloader][data-active]")).toHaveCount(0, {
    timeout: 12000,
  });
}
const isPinned = (page: Page, sel: string) =>
  page.locator(sel).evaluate((el) => getComputedStyle(el).position === "fixed");
test("hero headline words are in place 2.5s after the preloader", async ({
  page,
}) => {
  await boot(page);
  await page.waitForTimeout(2500);
  const ok = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("#hero h1 .w")].every((w) => {
      const m = new DOMMatrix(getComputedStyle(w).transform);
      return Math.abs(m.f) < 1 && Number(getComputedStyle(w).opacity) > 0.95;
    }),
  );
  expect(ok).toBe(true);
});
for (const chapter of ["dough", "fire", "finish"])
  test(`chapter ${chapter} pins in range and releases after`, async ({
    page,
  }) => {
    await boot(page);
    const pin = `#chapter-${chapter} .chapter-pin`;
    const top = await page
      .locator(pin)
      .evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const vh = await page.evaluate(() => innerHeight);
    await page.evaluate((y) => scrollTo(0, y), top + vh * 0.75);
    await expect.poll(() => isPinned(page, pin), { timeout: 6000 }).toBe(true);
    await page.evaluate((y) => scrollTo(0, y), top + vh * 4);
    await expect.poll(() => isPinned(page, pin), { timeout: 6000 }).toBe(false);
  });
test("End reaches the footer and PageDown reaches the collection", async ({
  page,
}) => {
  await boot(page);
  await page.keyboard.press("End");
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const f = document.querySelector("footer")!.getBoundingClientRect();
          return f.top < innerHeight;
        }),
      { timeout: 20000 },
    )
    .toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect
    .poll(() => page.evaluate(() => scrollY), { timeout: 5000 })
    .toBe(0);
  let reached = false;
  for (let i = 0; i < 80 && !reached; i++) {
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(120);
    reached = await page.evaluate(
      () =>
        document.querySelector("#collection")!.getBoundingClientRect().top <
        innerHeight * 0.6,
    );
  }
  expect(reached).toBe(true);
});
test("story anchor lands on the first chapter pin", async ({ page }) => {
  await boot(page);
  await expect(page.locator('.hero a[href="#chapter-dough"]')).toBeVisible();
  await page.locator('.hero a[href="#chapter-dough"]').focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(
      () =>
        page
          .locator("#chapter-dough .chapter-pin")
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      { timeout: 10000 },
    )
    .toBeLessThan(6);
});
test("the css tier has no pinned elements", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "css",
  );
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await context.close();
});
test("no approved quotes means no #quotes band in the DOM", async ({
  page,
}) => {
  await boot(page);
  await expect(page.locator("#quotes")).toHaveCount(0);
});
test("finale wordmark and CTA arrive visible with a petal burst flag", async ({
  page,
}) => {
  await boot(page);
  await page.keyboard.press("End");
  await expect(page.locator("#finale")).toHaveAttribute("data-arrived", "", {
    timeout: 20000,
  });
  await expect(page.locator(".finale-logo")).toBeVisible();
  await expect(page.locator(".finale .btn")).toBeVisible();
  await expect
    .poll(
      () =>
        page
          .locator(".finale-logo")
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      { timeout: 8000 },
    )
    .toBeGreaterThan(0.95);
});
test("full tier with a fine pointer enables card refraction; lite does not", async ({
  page,
  browser,
}) => {
  await boot(page);
  await expect(page.locator("#collection")).toHaveAttribute(
    "data-gl-refraction",
    "on",
  );
  const context = await browser.newContext();
  const lite = await context.newPage();
  await lite.addInitScript(
    `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});Object.defineProperty(navigator,'deviceMemory',{get:()=>2});`,
  );
  await lite.goto("/");
  await expect(lite.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "lite",
    { timeout: 12000 },
  );
  await expect(lite.locator("#collection")).not.toHaveAttribute(
    "data-gl-refraction",
    /.*/,
  );
  await context.close();
});
test("finale branch links reveal and underline on hover", async ({ page }) => {
  await boot(page);
  await page.keyboard.press("End");
  await expect(page.locator("#finale")).toHaveAttribute("data-arrived", "", {
    timeout: 20000,
  });
  const links = page.locator(".contact-finale a");
  await expect(links.first()).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.querySelectorAll(".contact-finale .w")].every(
            (w) => Number(getComputedStyle(w).opacity) > 0.95,
          ),
        ),
      { timeout: 8000 },
    )
    .toBe(true);
  const link = links.first();
  const after = (prop: "transform" | "opacity") =>
    link.evaluate((el, p) => getComputedStyle(el, "::after")[p], prop);
  // resting: a visible (identity-scaled) but quiet underline, so touch and css tiers keep an affordance
  expect(
    (await after("transform")) === "none" ||
      new RegExp("^matrix\\(1, 0, 0, 1").test(await after("transform")),
  ).toBe(true);
  const rest = Number(await after("opacity"));
  expect(rest).toBeGreaterThan(0.3);
  expect(rest).toBeLessThan(0.7);
  await link.hover();
  await expect
    .poll(async () => Number(await after("opacity")))
    .toBeGreaterThan(0.95);
});
