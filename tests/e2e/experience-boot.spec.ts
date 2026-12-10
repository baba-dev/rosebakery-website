import { test, expect } from "@playwright/test";
const main = "main[data-experience]";
test("reduced motion boots the css tier and stays scrollable", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4321/");
  await expect(page.locator(main)).toHaveAttribute("data-experience", "css");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight > innerHeight * 2,
    ),
  ).toBeTruthy();
  await context.close();
});
test("normal run reaches full or lite and anchors scroll", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(main)).toHaveAttribute(
    "data-experience",
    /^(full|lite|dom)$/,
    { timeout: 8000 },
  );
  await page.locator('a.btn-solid[href="#collection"]').first().click();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Math.abs(
            document.querySelector("#collection")!.getBoundingClientRect().top,
          ),
        ),
      { timeout: 20000 },
    )
    .toBeLessThan(40);
  await expect(page).toHaveURL(/#collection$/);
});
test("skip link moves focus target into view", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
test("boot failure leaves the static page intact", async ({ page }) => {
  await page.route(/\/_astro\/experience\.[^/]+\.js$/, (route) =>
    route.abort(),
  );
  await page.goto("/");
  await expect(page.locator("main")).toHaveAttribute(
    "data-experience",
    "static",
  );
  await expect(page.locator("h1")).toBeVisible();
  expect(
    await page.evaluate(() =>
      document.documentElement.classList.contains("js-experience"),
    ),
  ).toBeFalsy();
});
const watch = () => {
  const key = "sawPreloader";
  new MutationObserver((records) => {
    for (const r of records)
      if (
        r.attributeName === "data-active" &&
        (r.target as HTMLElement).hasAttribute("data-active")
      )
        sessionStorage.setItem(
          key,
          String(Number(sessionStorage.getItem(key) || 0) + 1),
        );
  }).observe(document, {
    attributes: true,
    subtree: true,
    attributeFilter: ["data-active"],
  });
};
test("preloader shows once, then is removed within 4s", async ({ page }) => {
  await page.addInitScript(watch);
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("sawPreloader")), {
      timeout: 4000,
    })
    .toBe("1");
  await expect(page.locator("[data-preloader]")).not.toHaveAttribute(
    "data-active",
    "",
    { timeout: 4500 },
  );
  await page.goto("/");
  await page.waitForTimeout(1200);
  expect(
    await page.evaluate(() => sessionStorage.getItem("sawPreloader")),
  ).toBe("1");
});
test("preloader never shows for reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(watch);
  await page.goto("http://127.0.0.1:4321/");
  await page.waitForTimeout(1200);
  expect(
    await page.evaluate(() => sessionStorage.getItem("sawPreloader")),
  ).toBeNull();
  await context.close();
});
test("blocked hero image still ends the preloader by 4s", async ({ page }) => {
  await page.route("**/media/scenes/hero/**", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("[data-preloader]")).not.toHaveAttribute(
    "data-active",
    "",
    { timeout: 4500 },
  );
  await expect(page.locator("h1")).toBeVisible();
});
test("a failure during the preloader never leaves scrolling locked", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "fonts", {
      get() {
        throw new Error("injected");
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("main")).toHaveAttribute(
    "data-experience",
    "static",
    { timeout: 8000 },
  );
  expect(
    await page.evaluate(() => document.documentElement.style.overflow),
  ).toBe("");
  await page.mouse.wheel(0, 1200);
  await expect
    .poll(() => page.evaluate(() => scrollY), { timeout: 4000 })
    .toBeGreaterThan(200);
});
