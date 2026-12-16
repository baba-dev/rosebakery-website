import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const main = "main[data-experience]";
const forceFull = `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});`;
async function boot(page: Page, path = "/visit/") {
  await page.addInitScript(forceFull);
  await page.goto(path);
  await expect(page.locator(main)).toHaveAttribute(
    "data-experience",
    /^(full|lite|dom)$/,
    { timeout: 12000 },
  );
}
/** Opacity of every branch-name word in a door (the words are what the choreography hides and reveals). */
const wordOpacities = (page: Page, door: number) =>
  page.evaluate(
    (d) =>
      [...document.querySelectorAll<HTMLElement>(`#door-${d} h2 .w`)].map(
        (w) => Number(getComputedStyle(w).opacity),
      ),
    door,
  );
const allVisible = (o: number[]) => o.length > 0 && o.every((v) => v > 0.95);
/** Scroll so the door's pin has fully played (past its pin range), then give the scrub time to settle. */
async function scrollThrough(page: Page, door: number) {
  const top = await page
    .locator(`#door-${door}`)
    .evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const vh = await page.evaluate(() => innerHeight);
  // pin length is +=150% of the viewport; stop just before release so the door is on screen
  await page.evaluate((y) => scrollTo(0, y), top + vh * 1.45);
}
test.describe("visit choreography (chromium, full tier)", () => {
  test("door primary button keeps its CSS hover lift and gains a magnetic pull on translate", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    await scrollThrough(page, 0);
    const btn = page.locator("#door-0 .door-actions .btn.btn-light");
    await expect
      .poll(() => btn.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeGreaterThan(0.95);
    const box = (await btn.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.5, {
      steps: 4,
    });
    // hover lift (CSS transform) still applies
    await expect
      .poll(() =>
        btn.evaluate((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform);
          return m.d > 1.02 && m.f < -2;
        }),
      )
      .toBe(true);
    // magnet owns `translate`, not `transform`
    await expect
      .poll(() => btn.evaluate((el) => getComputedStyle(el).translate))
      .not.toMatch(/^(none|0px( 0px)?)$/);
    await page.mouse.move(5, 5);
    await expect
      .poll(() => btn.evaluate((el) => getComputedStyle(el).translate))
      .toMatch(/^(none|0px( 0px)?)$/);
  });
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== "chromium", "full tier needs WebGL");
  });
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== "chromium", "full tier needs WebGL");
  });
  test("visit boots a motion tier", async ({ page }) => {
    await boot(page);
    await expect(page.locator(main)).toHaveAttribute(
      "data-experience",
      /^(full|lite|dom)$/,
    );
  });
  test("desktop doors pin", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    for (const d of [0, 1])
      await expect
        .poll(() =>
          page
            .locator(`#door-${d} .door-pin`)
            .evaluate((el) => !!el.parentElement?.closest(".pin-spacer")),
        )
        .toBe(true);
  });
  test("both branch names become visible while scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    // choreographed: the second branch name is held back until its door plays
    await expect
      .poll(async () => (await wordOpacities(page, 1)).every((v) => v < 0.05))
      .toBe(true);
    for (const d of [0, 1]) {
      await scrollThrough(page, d);
      await expect
        .poll(async () => allVisible(await wordOpacities(page, d)), {
          timeout: 8000,
        })
        .toBe(true);
      // the map pin has drawn itself
      await expect
        .poll(
          () =>
            page
              .locator(`#door-${d} .pin-glyph path`)
              .evaluate((p) =>
                parseFloat(getComputedStyle(p).strokeDashoffset || "0"),
              ),
          { timeout: 8000 },
        )
        .toBeLessThan(0.02);
    }
  });
  test("door two eases the page to cream, then restores", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    await scrollThrough(page, 1);
    await expect
      .poll(
        () =>
          page.evaluate(
            () => getComputedStyle(document.querySelector(".home")!).backgroundColor,
          ),
        { timeout: 8000 },
      )
      .toBe("rgb(242, 232, 207)");
    await page.evaluate(() => scrollTo(0, 0));
    await expect
      .poll(
        () =>
          page.evaluate(
            () => getComputedStyle(document.querySelector(".home")!).backgroundColor,
          ),
        { timeout: 8000 },
      )
      .toBe("rgb(248, 245, 236)");
  });
  test("reach arrives with cascading lines", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    const reach = page.locator("[data-reach]");
    await expect(reach).not.toHaveAttribute("data-arrived", "");
    // lines start held back for the cascade
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>(".reach-line")].every(
          (l) => Number(getComputedStyle(l).opacity) < 0.05,
        ),
      ),
    ).toBe(true);
    await reach.scrollIntoViewIfNeeded();
    await expect(reach).toHaveAttribute("data-arrived", "", { timeout: 8000 });
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            [...document.querySelectorAll<HTMLElement>(".reach-line")].every(
              (l) => {
                const m = new DOMMatrix(getComputedStyle(l).transform);
                return Number(getComputedStyle(l).opacity) > 0.95 && Math.abs(m.f) < 1;
              },
            ),
          ),
        { timeout: 8000 },
      )
      .toBe(true);
  });
  test("pagehide teardown leaves every door word visible with no stale inline styles", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    await page.waitForTimeout(500);
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    const state = await page.evaluate(() => {
      const text = [
        ...document.querySelectorAll<HTMLElement>(
          ".door-copy *, .door-media, .threshold-copy *, .reach-copy *",
        ),
      ];
      return {
        stale: text
          .filter((el) => /opacity|visibility|transform|translate/.test(el.getAttribute("style") ?? ""))
          .map((el) => `${el.getAttribute("class")}: ${el.getAttribute("style")}`),
        hidden: [...document.querySelectorAll<HTMLElement>("#door-0 h2 .w, #door-1 h2 .w, .reach-line")].filter(
          (el) => Number(getComputedStyle(el).opacity) < 0.99 || getComputedStyle(el).visibility === "hidden",
        ).length,
        spacers: document.querySelectorAll(".pin-spacer").length,
        ghosts: document.querySelectorAll(".door-ghost").length,
        bg: (document.querySelector(".home") as HTMLElement).style.backgroundColor,
      };
    });
    expect(state).toEqual({ stale: [], hidden: 0, spacers: 0, ghosts: 0, bg: "" });
  });
  test("arabic visit mirrors the arch", async ({ page }) => {
    for (const [path, dir] of [
      ["/visit/", "ltr"],
      ["/ar/visit/", "rtl"],
    ] as const) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await boot(page, path);
      await scrollThrough(page, 0);
      // door one: a full arch, so the large radius sits on both top corners (start-end included)
      await expect
        .poll(
          () =>
            page
              .locator("#door-0 .door-media")
              .evaluate((el) => parseFloat(getComputedStyle(el).borderStartEndRadius)),
          { timeout: 8000 },
        )
        .toBeGreaterThan(200);
      await scrollThrough(page, 1);
      const radii = () =>
        page.locator("#door-1 .door-media").evaluate((el) => {
          const s = getComputedStyle(el);
          return { left: parseFloat(s.borderTopLeftRadius), right: parseFloat(s.borderTopRightRadius) };
        });
      // door two: one large corner on the inline start, facing the copy: top-left in LTR, top-right in RTL
      await expect
        .poll(async () => {
          const r = await radii();
          return dir === "ltr" ? r.left > 200 && r.right < 1 : r.right > 200 && r.left < 1;
        }, { timeout: 8000 })
        .toBe(true);
      // the slide comes from the inline end: once settled the media is fully in place
      const x = await page
        .locator("#door-1 .door-media")
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);
      expect(Math.abs(x)).toBeLessThan(2);
    }
  });
  test("back from home keeps door text visible", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await boot(page);
    await page.goto("/");
    await page.goBack();
    await expect(page).toHaveURL(/\/visit\/$/);
    for (const d of [0, 1]) {
      await expect(page.locator(`#door-${d} h2`)).toBeVisible();
      await scrollThrough(page, d);
      await expect
        .poll(async () => allVisible(await wordOpacities(page, d)), {
          timeout: 8000,
        })
        .toBe(true);
    }
  });
  test("visit has no axe violations", async ({ page }) => {
    await boot(page);
    await page.waitForTimeout(2500);
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const serious = r.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
    expect(serious).toEqual([]);
  });
});
test("mobile 390 has no horizontal overflow and no pin spacer", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  for (const path of ["/visit/", "/ar/visit/"]) {
    await page.goto(path);
    await expect(page.locator(main)).toHaveAttribute(
      "data-experience",
      /^(full|lite|dom)$/,
      { timeout: 12000 },
    );
    await page.waitForTimeout(800);
    expect(await page.locator(".pin-spacer").count()).toBe(0);
    // scroll the whole page so every reveal fires, then check nothing pokes out sideways
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 400) await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(1200);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    for (const d of [0, 1]) {
      await page.locator(`#door-${d} h2`).scrollIntoViewIfNeeded();
      await expect
        .poll(async () => allVisible(await wordOpacities(page, d)), { timeout: 8000 })
        .toBe(true);
    }
  }
  await context.close();
});
test("reduced motion shows everything without js-experience", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/visit/");
  await expect(page.locator(main)).toHaveAttribute("data-experience", "css");
  expect(
    await page.evaluate(() => document.documentElement.classList.contains("js-experience")),
  ).toBe(false);
  for (const sel of ["#threshold h1", "#door-0 h2", "#door-1 h2", ".reach-line", ".door-media img"])
    for (const el of await page.locator(sel).all()) await expect(el).toBeVisible();
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".door-copy *, .reach-line, .threshold-copy *")].every(
        (el) => Number(getComputedStyle(el).opacity) > 0.99,
      ),
    ),
  ).toBe(true);
  expect(await page.locator(".pin-spacer").count()).toBe(0);
  await context.close();
});
for (const [label, viewport, mobile] of [
  ["desktop", { width: 1280, height: 800 }, false],
  ["mobile 390", { width: 390, height: 800 }, true],
] as const)
  test(`${label}: contact lines and door actions take keyboard focus before they are scrolled into view`, async ({
    browser,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "motion tier needs WebGL");
    const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile });
    const page = await context.newPage();
    await page.addInitScript(forceFull);
    await page.goto("/visit/");
    await expect(page.locator(main)).toHaveAttribute("data-experience", /^(full|lite|dom)$/, { timeout: 12000 });
    await page.waitForTimeout(500);
    for (const sel of [".reach-line--primary", "#door-1 .door-actions .btn-light", "#door-0 .door-actions .btn-ghost"]) {
      await page.evaluate(() => scrollTo(0, 0));
      const landed = await page.locator(sel).evaluate((el: HTMLElement) => {
        el.focus();
        return document.activeElement === el;
      });
      expect(landed, sel).toBe(true);
      // once focused, the scene must show it (it arrives instead of staying faded)
      await expect
        .poll(() => page.locator(sel).evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 8000 })
        .toBeGreaterThan(0.95);
    }
    // keyboard: Tab from the last door action reaches the WhatsApp line
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator("#door-1 .door-actions .btn-ghost").evaluate((el: HTMLElement) => el.focus());
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.classList.contains("reach-line--primary"))).toBe(true);
    await context.close();
  });

const fabHidden = (page: Page) =>
  page.locator(".wa-fab").evaluate((el) => getComputedStyle(el).visibility === "hidden");
test("fab is hidden at the top of the homepage and shown after the hero", async ({ page }) => {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "full tier needs WebGL");
  await boot(page, "/");
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "hidden");
  await expect.poll(() => fabHidden(page)).toBe(true);
  // an invisible control must not take keyboard focus
  const focused = await page.locator(".wa-fab").evaluate((el: HTMLElement) => {
    el.focus();
    return document.activeElement === el;
  });
  expect(focused).toBe(false);
  await page.evaluate(() => {
    const h = document.querySelector("#hero") as HTMLElement;
    scrollTo(0, h.offsetTop + h.offsetHeight + 400);
  });
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "shown", { timeout: 8000 });
  await expect.poll(() => fabHidden(page)).toBe(false);
  await expect
    .poll(() => page.locator(".wa-fab").evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0.95);
  const focusedShown = await page.locator(".wa-fab").evaluate((el: HTMLElement) => {
    el.focus();
    return document.activeElement === el;
  });
  expect(focusedShown).toBe(true);
});
test("fab tucks away in the visit reach section", async ({ page }) => {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "full tier needs WebGL");
  await boot(page, "/visit/");
  await page.evaluate(() => {
    const t = document.querySelector("[data-threshold]") as HTMLElement;
    scrollTo(0, t.offsetTop + t.offsetHeight + 200);
  });
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "shown", { timeout: 8000 });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "tucked", { timeout: 8000 });
  await expect.poll(() => fabHidden(page)).toBe(true);
});
test("fab stays visible with reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(main)).toHaveAttribute("data-experience", "css");
  await expect(page.locator(".wa-fab")).not.toHaveAttribute("data-fab", /.*/);
  await expect(page.locator(".wa-fab")).toBeVisible();
  await context.close();
});
test("fab has no data-fab attribute without the engine", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/visit/");
  await expect(page.locator(".wa-fab")).not.toHaveAttribute("data-fab", /.*/);
  await expect(page.locator(".wa-fab")).toBeVisible();
  await context.close();
});
test("pagehide teardown leaves the fab visible", async ({ page }) => {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "full tier needs WebGL");
  await boot(page, "/");
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "hidden");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(page.locator(".wa-fab")).not.toHaveAttribute("data-fab", /.*/);
  await expect.poll(() => fabHidden(page)).toBe(false);
  expect(await page.locator(".wa-fab").evaluate((el) => el.getAttribute("style") ?? "")).not.toMatch(/opacity|transform|translate/);
});

test("fab is never painted visible after the engine marks it hidden (no flash then fade)", async ({ page }) => {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "full tier needs WebGL");
  await page.addInitScript(() => {
    const w = window as unknown as { __fabSamples: Array<{ v: string; o: number }> };
    w.__fabSamples = [];
    new MutationObserver(() => {
      const el = document.querySelector<HTMLElement>(".wa-fab");
      if (!el || el.dataset.fab !== "hidden") return;
      const cs = getComputedStyle(el);
      w.__fabSamples.push({ v: cs.visibility, o: Number(cs.opacity) });
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-fab"] });
  });
  await boot(page, "/visit/");
  await expect(page.locator(".wa-fab")).toHaveAttribute("data-fab", "hidden");
  const samples = await page.evaluate(
    () => (window as unknown as { __fabSamples: Array<{ v: string; o: number }> }).__fabSamples,
  );
  expect(samples.length).toBeGreaterThan(0);
  // the first application of "hidden" must already be invisible, not mid-fade
  expect(samples[0].v === "hidden" || samples[0].o === 0).toBe(true);
});
test("phone landscape: doors are not pinned and their buttons stay inside the viewport", async ({ page }) => {
  test.skip(page.context().browser()?.browserType().name() !== "chromium", "full tier needs WebGL");
  await page.setViewportSize({ width: 844, height: 390 });
  await boot(page);
  expect(await page.locator(".pin-spacer").count()).toBe(0);
  for (const d of [0, 1]) {
    const btn = page.locator(`#door-${d} .door-actions .btn`).first();
    await btn.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const r = await btn.evaluate((el) => {
      const b = el.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, vh: innerHeight };
    });
    expect(r.top).toBeGreaterThanOrEqual(0);
    expect(r.bottom).toBeLessThanOrEqual(r.vh);
  }
});
for (const [lang, path] of [["en", "/"], ["ar", "/ar/"]] as const) {
  for (const js of [true, false]) {
    test(`finale branch names keep a gap between words (${lang}, js ${js ? "on" : "off"})`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: js });
      const page = await context.newPage();
      await page.goto(path);
      const gaps = await page.evaluate(() => {
        const out: number[] = [];
        document.querySelectorAll(".contact-finale a").forEach((a) => {
          const ws = [...a.querySelectorAll<HTMLElement>(".w")];
          for (let i = 1; i < ws.length; i++) {
            const p = ws[i - 1].getBoundingClientRect(), c = ws[i].getBoundingClientRect();
            out.push(document.dir === "rtl" || getComputedStyle(a).direction === "rtl" ? p.left - c.right : c.left - p.right);
          }
        });
        return out;
      });
      // Arabic finale labels are all single words today, so only English must yield word pairs
      if (lang === "en") expect(gaps.length).toBeGreaterThan(0);
      for (const g of gaps) expect(g).toBeGreaterThan(0);
      await context.close();
    });
  }
}
