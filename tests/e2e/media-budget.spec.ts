import { test, expect } from "@playwright/test";
for (const locale of ["en", "ar"])
  for (const width of [390, 1440])
    test(`static media budget ${locale} ${width}`, async ({ page }, info) => {
      test.skip(
        info.project.name !== "chromium",
        "Chromium Resource Timing reference",
      );
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => {
        const stats = { lcp: 0, cls: 0 };
        Object.defineProperty(window, "roseLabMetrics", { value: stats });
        if (
          PerformanceObserver.supportedEntryTypes.includes(
            "largest-contentful-paint",
          )
        )
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) stats.lcp = entry.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        if (PerformanceObserver.supportedEntryTypes.includes("layout-shift"))
          new PerformanceObserver((list) => {
            for (const raw of list.getEntries()) {
              const e = raw as PerformanceEntry & {
                hadRecentInput: boolean;
                value: number;
              };
              if (!e.hadRecentInput) stats.cls += e.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
      });
      const unexpected: string[] = [];
      page.on("request", (r) => {
        if (
          /^https?:/.test(r.url()) &&
          new URL(r.url()).origin !== "http://127.0.0.1:4321"
        )
          unexpected.push(r.url());
      });
      await page.goto(locale === "ar" ? "/ar/" : "/");
      await page.evaluate(() => document.fonts.ready);
      await expect
        .poll(() =>
          page
            .locator("main picture")
            .first()
            .locator("img")
            .evaluate(
              (i: HTMLImageElement) => i.complete && i.naturalWidth > 0,
            ),
        )
        .toBe(true);
      const initial = await page.evaluate(() => ({
        resources: performance.getEntriesByType("resource").map((e) => {
          const r = e as PerformanceResourceTiming;
          return {
            url: r.name,
            bytes: r.encodedBodySize,
            kind: r.initiatorType,
          };
        }),
        metrics: (
          window as unknown as { roseLabMetrics: { lcp: number; cls: number } }
        ).roseLabMetrics,
      }));
      for (const image of await page.locator("main picture img").all()) {
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (i: HTMLImageElement) => i.complete && i.naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
      const resources = await page.evaluate(() =>
        performance.getEntriesByType("resource").map((e) => {
          const r = e as PerformanceResourceTiming;
          return {
            url: r.name,
            bytes: r.encodedBodySize,
            kind: r.initiatorType,
          };
        }),
      );
      const photoBytes = resources
        .filter((r) => r.url.includes("/media/scenes/"))
        .reduce((sum, r) => sum + r.bytes, 0);
      const scriptBytes = resources
        .filter((r) => r.kind === "script" || /\.m?js(?:\?|$)/.test(r.url))
        .reduce((sum, r) => sum + r.bytes, 0);
      expect(unexpected).toEqual([]);
      expect(photoBytes).toBeGreaterThan(0);
      expect(photoBytes).toBeLessThan(width === 390 ? 200000 : 500000);
      expect(scriptBytes).toBeLessThan(130000);
      expect(
        resources.filter((r) =>
          /\/media\/(layers|effects|placeholders|plates|motion)\//.test(r.url),
        ),
      ).toEqual([]);
      await info.attach("media-budget.json", {
        body: JSON.stringify(
          { locale, width, photoBytes, scriptBytes, initial },
          null,
          2,
        ),
        contentType: "application/json",
      });
    });
