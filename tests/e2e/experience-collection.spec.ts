import { test, expect, type Page } from "@playwright/test";
test.beforeEach(({ browserName }) => {
  test.skip(
    browserName !== "chromium",
    "full tier needs WebGL, which the CI Firefox and WebKit runners lack; the DOM-tier fallback is covered by experience-boot",
  );
});
const forceFull = `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});`;
async function boot(page: Page, path = "/") {
  await page.addInitScript(forceFull);
  await page.goto(path);
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "full",
    { timeout: 12000 },
  );
  await expect(page.locator("[data-preloader][data-active]")).toHaveCount(0, {
    timeout: 12000,
  });
}
for (const [locale, path, price, soon] of [
  ["en", "/", /^OMR \d+\.\d{3}$/, "Ordering opens soon"],
  ["ar", "/ar/", /ر\.ع\.$/, "الطلب يبدأ قريبًا"],
] as const)
  test(`collection ${locale}: 15 priced cards and honest ordering state`, async ({
    page,
  }) => {
    await boot(page, path);
    await expect(page.locator("[data-card]")).toHaveCount(15);
    for (const text of await page
      .locator("[data-card] .price")
      .allTextContents())
      expect(text.trim()).toMatch(price);
    await expect(page.locator("span[data-order-soon]")).toHaveCount(15);
    for (const text of await page
      .locator("span[data-order-soon]")
      .allTextContents())
      expect(text.trim()).toBe(soon);
    await expect(page.locator("#collection a[href*=\"wa.me\"]")).toHaveCount(0);
  });
test("desktop collection is a pinned rail that slides sideways", async ({
  page,
}) => {
  await boot(page);
  const top = await page
    .locator("#collection")
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const vh = await page.evaluate(() => innerHeight);
  await page.evaluate((y) => scrollTo(0, y), top + vh * 0.9);
  await expect
    .poll(
      () =>
        page
          .locator("#collection")
          .evaluate((el) => getComputedStyle(el).position),
      { timeout: 6000 },
    )
    .toBe("fixed");
  const x = () =>
    page
      .locator(".gallery-track")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  await expect
    .poll(async () => Math.abs(await x()), { timeout: 6000 })
    .toBeGreaterThan(40);
});
test("mobile collection stays vertical with no horizontal overflow", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.addInitScript(forceFull);
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    /^(full|lite)$/,
    { timeout: 12000 },
  );
  const dims = await page.evaluate(() => {
    const t = document.querySelector(".gallery-track")!.getBoundingClientRect();
    return {
      w: t.width,
      vw: innerWidth,
      sw: document.documentElement.scrollWidth,
      pos: getComputedStyle(document.querySelector("#collection")!).position,
    };
  });
  expect(dims.w).toBeLessThanOrEqual(dims.vw);
  expect(dims.sw).toBeLessThanOrEqual(dims.vw);
  expect(dims.pos).not.toBe("fixed");
  await context.close();
});
