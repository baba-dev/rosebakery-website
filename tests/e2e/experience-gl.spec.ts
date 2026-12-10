import { test, expect } from "@playwright/test";
test.beforeEach(({ browserName }) => {
  test.skip(
    browserName !== "chromium",
    "full tier needs WebGL, which the CI Firefox and WebKit runners lack; the DOM-tier fallback is covered by experience-boot",
  );
});
const canvas = "canvas[data-gl]";
const heroScene = "#hero [data-gl-scene]";
test("stage canvas is hidden from AT, inert and DPR-capped", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(canvas)).toHaveCount(1, { timeout: 12000 });
  await expect(page.locator(canvas)).toHaveAttribute("aria-hidden", "true");
  expect(
    await page
      .locator(canvas)
      .evaluate((el) => getComputedStyle(el).pointerEvents),
  ).toBe("none");
  expect(
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("canvas[data-gl]")!;
      return c.width <= 1.5 * innerWidth + 1;
    }),
  ).toBeTruthy();
});
test("hero plane becomes ready and the image fades but stays in the DOM", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(heroScene)).toHaveAttribute("data-gl-ready", "", {
    timeout: 12000,
  });
  await expect
    .poll(() =>
      page
        .locator(`${heroScene} img`)
        .evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe("0");
  await expect(page.locator(`${heroScene} img`)).toHaveCount(1);
});
test("context loss and restore flip the state attribute", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-state",
    "running",
    { timeout: 12000 },
  );
  await page
    .locator(canvas)
    .evaluate((el) =>
      el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await expect(page.locator(canvas)).toHaveAttribute("data-gl-state", "lost");
  await page
    .locator(canvas)
    .evaluate((el) => el.dispatchEvent(new Event("webglcontextrestored")));
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-state",
    "running",
  );
});
test("a hidden tab stops rendering frames", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-state",
    "running",
    { timeout: 12000 },
  );
  const frames = () =>
    page
      .locator(canvas)
      .evaluate((el) => Number(el.getAttribute("data-gl-frames")));
  const a = await frames();
  await expect.poll(frames, { timeout: 4000 }).toBeGreaterThan(a);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator(canvas)).toHaveAttribute("data-gl-state", "paused");
  const b = await frames();
  await page.waitForTimeout(300);
  expect(await frames()).toBe(b);
});
test("an aborted depth request leaves the hero image visible", async ({
  page,
}) => {
  await page.route("**/media/depth/hero/**", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    /^(full|lite)$/,
    { timeout: 12000 },
  );
  await page.waitForTimeout(1500);
  await expect(page.locator(heroScene)).not.toHaveAttribute(
    "data-gl-ready",
    "",
  );
  expect(
    await page
      .locator(`${heroScene} img`)
      .evaluate((el) => getComputedStyle(el).opacity),
  ).toBe("1");
});
const forceTier = (cores: number, memory: number) =>
  `Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>${cores}});Object.defineProperty(navigator,'deviceMemory',{get:()=>${memory}});`;
test("full tier builds particles up to the 1200 cap with distortion on", async ({
  page,
}) => {
  await page.addInitScript(forceTier(8, 8));
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "full",
    { timeout: 12000 },
  );
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-distortion",
    "on",
  );
  const n = Number(
    await page.locator(canvas).getAttribute("data-gl-particles"),
  );
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(1200);
});
test("lite tier clamps particles to 300 and disables distortion", async ({
  page,
}) => {
  await page.addInitScript(forceTier(2, 2));
  await page.goto("/");
  await expect(page.locator("main[data-experience]")).toHaveAttribute(
    "data-experience",
    "lite",
    { timeout: 12000 },
  );
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-distortion",
    "off",
  );
  const n = Number(
    await page.locator(canvas).getAttribute("data-gl-particles"),
  );
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(300);
});
test("scroll velocity rises while scrolling and decays to zero after", async ({
  page,
}) => {
  await page.addInitScript(forceTier(8, 8));
  await page.goto("/");
  await expect(page.locator(canvas)).toHaveAttribute(
    "data-gl-state",
    "running",
    { timeout: 12000 },
  );
  await expect(page.locator("[data-preloader][data-active]")).toHaveCount(0, {
    timeout: 12000,
  });
  const vel = () =>
    page
      .locator(canvas)
      .evaluate((el) => Number(el.getAttribute("data-gl-velocity")));
  let peak = 0;
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(60);
    peak = Math.max(peak, await vel());
  }
  expect(peak).toBeGreaterThan(0.005);
  let last = -1;
  await expect
    .poll(
      async () => {
        const y = await page.evaluate(() => scrollY);
        const moved = y !== last;
        last = y;
        return moved;
      },
      { timeout: 8000, intervals: [300] },
    )
    .toBe(false);
  await expect.poll(vel, { timeout: 1000 }).toBeLessThan(0.01);
});
test("shaders compile and the render loop throws nothing while scrolling", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => {
    if (/not compiled|ERROR: 0:|INVALID_OPERATION/.test(m.text()))
      problems.push(m.text().slice(0, 160));
  });
  await page.addInitScript(forceTier(8, 8));
  await page.goto("/");
  await expect(page.locator(heroScene)).toHaveAttribute("data-gl-ready", "", {
    timeout: 12000,
  });
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(250);
  }
  expect(problems).toEqual([]);
});
test("lost context brings the page images back and a restore re-hides them", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(heroScene)).toHaveAttribute("data-gl-ready", "", {
    timeout: 12000,
  });
  await page
    .locator(canvas)
    .evaluate((el) =>
      el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await expect(page.locator(heroScene)).not.toHaveAttribute(
    "data-gl-ready",
    "",
  );
  await expect
    .poll(
      () =>
        page
          .locator(`${heroScene} img`)
          .evaluate((el) => getComputedStyle(el).opacity),
      { timeout: 3000 },
    )
    .toBe("1");
  await page
    .locator(canvas)
    .evaluate((el) => el.dispatchEvent(new Event("webglcontextrestored")));
  await expect(page.locator(heroScene)).toHaveAttribute("data-gl-ready", "", {
    timeout: 8000,
  });
});
