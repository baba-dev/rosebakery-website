import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560];
for (const locale of ["en", "ar"])
  for (const width of widths)
    test(`${locale} at ${width}px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.goto(locale === "ar" ? "/ar/" : "/");
      await expect(page.locator("html")).toHaveAttribute(
        "dir",
        locale === "ar" ? "rtl" : "ltr",
      );
      await expect(page.locator("main [data-scene]")).toHaveCount(6);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBeTruthy();
      if (info.project.name === "chromium" && [390, 1440].includes(width)) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: info.outputPath(`${locale}-${width}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    });
test("mobile menu and equivalent locale routes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.locator(".mobile-menu");
  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open", "");
  await menu.locator("summary").click();
  await menu.getByRole("link", { name: "Collection" }).click();
  await expect(page).toHaveURL(/#collection$/);
  await expect(menu).not.toHaveAttribute("open", "");
  await menu.locator("summary").click();
  await menu.getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar\/$/);
});
for (const locale of ["en", "ar"])
  test(`accessibility ${locale}`, async ({ page }) => {
    await page.goto(locale === "ar" ? "/ar/" : "/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  });
test("reduced motion and no script content", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4321/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("main [data-scene]")).toHaveCount(6);
  await context.close();
});
