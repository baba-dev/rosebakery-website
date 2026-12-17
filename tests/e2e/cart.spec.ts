import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
// Runs against the demo build (PUBLIC_CART_DEMO=1), where every menu item is orderable.
// Reduced motion gives the plain scrollable rail; the pinned GSAP rail of the full tier cannot be scrolled by Playwright.
test.use({ reducedMotion: "reduce" });
const NUMBER = "96871718871";
async function spyOpen(page: Page) {
  await page.addInitScript(() => {
    (window as any).__opened = [];
    window.open = ((u: string) => {
      (window as any).__opened.push(u);
      return {};
    }) as any;
  });
}
const opened = (page: Page) => page.evaluate(() => (window as any).__opened as string[]);
async function addByName(page: Page, name: string, times = 1) {
  const card = page.locator("[data-card]", { hasText: name });
  await card.scrollIntoViewIfNeeded();
  for (let i = 0; i < times; i++) await card.locator("[data-cart-add]").click();
}
async function openCart(page: Page) {
  await page.locator("[data-cart-open]").first().click();
  await expect(page.locator("[data-cart-panel]")).toBeVisible();
}
test("en: add items, check the cart and send the WhatsApp order", async ({ page }) => {
  await spyOpen(page);
  await page.goto("/");
  await addByName(page, "Butter Croissant", 2);
  await addByName(page, "Rose Latte");
  await expect(page.locator("[data-cart-count]").first()).toHaveText("3");
  await openCart(page);
  await expect(page.locator(".cart-line")).toHaveCount(2);
  await expect(page.locator("[data-cart-total]")).toHaveText("OMR 4.400");
  await expect(page.locator(".cart-tax")).toBeVisible();
  await page.getByLabel("Your name").fill("Aisha");
  await page.getByLabel("Al Qurm").check();
  await page.getByLabel("Note (optional)").fill("no nuts please");
  await page.locator("[data-cart-send]").click();
  const urls = await opened(page);
  expect(urls).toHaveLength(1);
  expect(urls[0].startsWith(`https://wa.me/${NUMBER}?text=`)).toBe(true);
  const text = decodeURIComponent(urls[0].split("?text=")[1]);
  expect(text).toMatch(/^Hello Rose Bakery! New pickup order RB-[A-Z2-9]{4}:\n2 × Butter Croissant — OMR 2.400\n1 × Rose Latte — OMR 2.000\nTotal: OMR 4.400 \(excl. tax\)\nName: Aisha\nBranch: Al Qurm\nPickup: As soon as possible\nNote: no nuts please$/);
});
test("ar: dialog is RTL and the message is Arabic", async ({ page }) => {
  await spyOpen(page);
  await page.goto("/ar/");
  await addByName(page, "كرواسون بالزبدة");
  await openCart(page);
  await expect(page.locator("[data-cart-panel]")).toHaveCSS("direction", "rtl");
  await page.getByLabel("اسمك").fill("عائشة");
  await page.getByLabel("القرم").check();
  await page.locator("[data-cart-send]").click();
  const text = decodeURIComponent((await opened(page))[0].split("?text=")[1]);
  expect(text).toContain("كرواسون بالزبدة");
  expect(text).toContain("الفرع: القرم");
  expect(text).toMatch(/ر\.ع\./);
});
test("cart survives reload and syncs across tabs; add spam caps at 99", async ({ context, page }) => {
  await page.goto("/");
  await addByName(page, "Rose Latte");
  await page.reload();
  await expect(page.locator("[data-cart-count]").first()).toHaveText("1");
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.locator("[data-cart-count]").first()).toHaveText("1");
  await addByName(other, "Rose Latte");
  await expect(page.locator("[data-cart-count]").first()).toHaveText("2");
  await addByName(page, "Rose Latte", 120);
  await expect(page.locator("[data-cart-count]").first()).toHaveText("99");
});
test("stale or corrupt stored carts start empty without errors", async ({ browser }) => {
  for (const stored of ['{"gone-item":2}', "{bad"]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript((v) => localStorage.setItem("rose:cart:v1", v), stored);
    await page.goto("/");
    await openCart(page);
    await expect(page.locator("[data-cart-empty]")).toBeVisible();
    await expect(page.locator("[data-cart-send]")).toBeDisabled();
    expect(errors).toEqual([]);
    await context.close();
  }
});
test("keyboard: opens, traps in the dialog, Escape returns focus; no serious axe issues", async ({ page }) => {
  await page.goto("/");
  await addByName(page, "Rose Latte");
  const opener = page.locator("[data-cart-open]").first();
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-cart-panel]")).toBeVisible();
  expect(await page.evaluate(() => !!document.activeElement?.closest("[data-cart-panel]"))).toBe(true);
  const r = await new AxeBuilder({ page }).include("[data-cart-panel]").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-cart-panel]")).toBeHidden();
  await expect(opener).toBeFocused();
});

test("a visible order button appears after adding and stays in view", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".cart-fab")).toBeHidden();
  await addByName(page, "Rose Latte");
  await expect(page.locator(".cart-fab")).toBeInViewport();
  await expect(page.locator(".cart-fab")).toContainText("1");
  await page.locator(".cart-fab").click();
  await expect(page.locator("[data-cart-panel]")).toBeVisible();
});
test("keyboard focus stays in the cart after +, and after Remove", async ({ page }) => {
  await page.goto("/");
  await addByName(page, "Rose Latte");
  await openCart(page);
  await page.locator('.cart-line [data-act="inc"]').first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('.cart-line [data-act="inc"]').first()).toBeFocused();
  await page.locator('.cart-line [data-act="rm"]').first().focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => !!document.activeElement?.closest("[data-cart-panel]"))).toBe(true);
});
test("tapping inside the panel padding does not close it", async ({ page }) => {
  await page.goto("/");
  await addByName(page, "Rose Latte");
  await openCart(page);
  await page.locator("[data-cart-panel]").click({ position: { x: 8, y: 300 } });
  await expect(page.locator("[data-cart-panel]")).toBeVisible();
});
test("a blocked popup falls back to opening WhatsApp in the same tab", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = (() => null) as any;
  });
  await page.route("https://wa.me/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>wa</title>ok" }));
  await page.goto("/");
  await addByName(page, "Rose Latte");
  await openCart(page);
  await page.getByLabel("Your name").fill("Aisha");
  await page.getByLabel("Al Qurm").check();
  await page.locator("[data-cart-send]").click();
  await page.waitForURL(/^https:\/\/wa\.me\//);
});
