import { test, expect, type Page } from "@playwright/test";
test.beforeEach(({ browserName }) => {
  test.skip(
    browserName !== "chromium",
    "full tier needs WebGL, which the CI Firefox and WebKit runners lack; the DOM-tier fallback is covered by experience-boot",
  );
});
const forceFull = `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});`;
async function bootAr(page: Page) {
  await page.addInitScript(forceFull);
  await page.goto("/ar/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    /^(full|lite)$/,
    { timeout: 12000 },
  );
}
test("arabic page is rtl and hero words are whole source words", async ({
  page,
}) => {
  await bootAr(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const result = await page.evaluate(() =>
    [...document.querySelectorAll("#hero h1 .line")].map((line) => ({
      source: (line.textContent ?? "").replace(/\s+/g, " ").trim(),
      words: [...line.querySelectorAll(".w")].map((w) =>
        (w.textContent ?? "").trim(),
      ),
    })),
  );
  for (const line of result) {
    expect(line.words.join(" ")).toBe(line.source);
    for (const w of line.words) expect(w).not.toMatch(/\s/);
  }
});
test("first hero word enters from the right in rtl", async ({ page }) => {
  await bootAr(page);
  const x = await page
    .locator("#hero h1 .w")
    .first()
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  expect(x).toBeGreaterThan(0);
});
test("first gallery card sits at the inline-start (right) edge before the rail slides", async ({
  page,
}) => {
  await bootAr(page);
  const geo = await page.evaluate(() => {
    const c = document.querySelector("[data-card]")!.getBoundingClientRect();
    return { right: c.right, left: c.left, vw: innerWidth };
  });
  expect(geo.right).toBeGreaterThan(geo.vw * 0.5);
  expect(geo.left).toBeGreaterThan(geo.vw * 0.2);
});
for (const width of [320, 390, 768, 1280, 2560])
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await bootAr(page);
    await page.waitForTimeout(800);
    const widths = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      vw: innerWidth,
    }));
    expect(widths.sw).toBeLessThanOrEqual(widths.vw);
  });
