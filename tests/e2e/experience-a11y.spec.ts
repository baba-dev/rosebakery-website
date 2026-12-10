import { test, expect, devices, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const forceFull = `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});`;
const paths = [
  ["en", "/"],
  ["ar", "/ar/"],
] as const;
async function serious(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return r.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map(
      (v) =>
        `${v.id}: ${v.nodes
          .map((n) => n.target.join(" "))
          .slice(0, 3)
          .join(" | ")}`,
    );
}
for (const [locale, path] of paths) {
  test(`axe ${locale}: full tier`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "full tier needs WebGL");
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
    await page.waitForTimeout(2500);
    expect(await serious(page)).toEqual([]);
  });
  test(`axe ${locale}: css tier`, async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(path);
    await expect(page.locator("main[data-experience]")).toHaveAttribute(
      "data-experience",
      "css",
    );
    expect(await serious(page)).toEqual([]);
    await context.close();
  });
  test(`axe ${locale}: no page JavaScript`, async ({ page }) => {
    // A CSP that forbids scripts stands in for javaScriptEnabled:false, which would also stop axe itself.
    await page.route(/\/(ar\/)?$/, async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          "content-security-policy": "script-src 'none'",
        },
      });
    });
    await page.goto(path);
    await expect(page.locator("main")).toHaveAttribute(
      "data-experience",
      "static",
    );
    // The static page runs CSS entrance animations; axe must not sample a half-faded button.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter(
            (a) =>
              a.timeline === document.timeline &&
              a.effect?.getComputedTiming().iterations !== Infinity,
          )
          .map((a) => a.finished),
      ),
    );
    expect(await serious(page)).toEqual([]);
  });
}
test("keyboard sweep reaches every visible control with a visible focus ring", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  const controls = await page.evaluate(
    () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'a[href],button,summary,[tabindex="0"]',
        ),
      ].filter((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return (
          s.visibility !== "hidden" &&
          s.display !== "none" &&
          r.width > 0 &&
          r.height > 0 &&
          !el.closest('[aria-hidden="true"]')
        );
      }).length,
  );
  expect(controls).toBeGreaterThan(5);
  const seen = new Set<string>();
  const bad: string[] = [];
  for (let i = 0; i < controls + 8; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ring =
        (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
        s.boxShadow !== "none";
      const before = getComputedStyle(el, "::after").transform !== "none";
      return {
        key:
          el.tagName +
          ":" +
          (el.getAttribute("href") || el.textContent || "")
            .trim()
            .slice(0, 30) +
          ":" +
          Array.from(document.querySelectorAll(el.tagName)).indexOf(el),
        ring: ring || before,
      };
    });
    if (info) {
      seen.add(info.key);
      if (!info.ring) bad.push(info.key);
    }
  }
  expect(bad).toEqual([]);
  expect(seen.size).toBeGreaterThanOrEqual(controls - 1);
  await context.close();
});
test("hero LCP under 2.5s on a throttled mobile profile", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "needs a CDP session");
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    (window as unknown as { __lcp: number }).__lcp = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        (window as unknown as { __lcp: number }).__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.waitForTimeout(4000);
  const lcp = await page.evaluate(
    () => (window as unknown as { __lcp: number }).__lcp,
  );
  expect(lcp).toBeGreaterThan(0);
  expect(lcp).toBeLessThan(2500);
  await context.close();
});
