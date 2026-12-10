import { test, expect } from "@playwright/test";
for (const locale of ["en", "ar"])
  for (const width of [390, 768, 1440])
    test(`media integrity ${locale} ${width}`, async ({ page }, info) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width, height: 900 });
      const requests: string[] = [];
      const failures: string[] = [];
      page.on("request", (r) => {
        requests.push(r.url());
      });
      page.on("response", (r) => {
        if (r.status() >= 400 && r.request().resourceType() === "image")
          failures.push(r.url());
      });
      await page.goto(locale === "ar" ? "/ar/" : "/");
      const pictures = page.locator("main picture[data-media-scene]");
      await expect(pictures).toHaveCount(6);
      const hero = pictures.first().locator("img");
      await expect(hero).toHaveAttribute("loading", "eager");
      await expect(hero).toHaveAttribute("fetchpriority", "high");
      for (const [index, picture] of (await pictures.all()).entries()) {
        await expect(picture).toHaveAttribute("data-media-status", "generated");
        const image = picture.locator("img");
        if (index > 0) await expect(image).toHaveAttribute("loading", "lazy");
        await picture.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
            ),
          )
          .toBe(true);
        const url = await image.evaluate(
          (img: HTMLImageElement) => img.currentSrc,
        );
        expect(new URL(url).origin).toBe(new URL(page.url()).origin);
        expect(url).toMatch(/\.(avif|webp)$/);
        expect(url).toContain(
          width < 768
            ? "/mobile-"
            : locale === "ar" &&
                (await picture.getAttribute("data-media-scene")) === "hero"
              ? "/rtl-"
              : "/desktop-",
        );
      }
      expect(failures).toEqual([]);
      expect(
        requests.filter((url) =>
          /\/media\/(placeholders|layers|effects|plates|motion)\//.test(url),
        ),
      ).toEqual([]);
      if (info.project.name === "chromium") {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: info.outputPath(`media-${locale}-${width}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    });
