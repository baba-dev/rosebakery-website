import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://127.0.0.1:4321", trace: "retain-on-failure" },
  webServer: [
    {
      command: "npm run build && npx astro preview --host 127.0.0.1 --port 4321",
      url: "http://127.0.0.1:4321",
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      // Demo build: every menu item orderable so the cart can be exercised. Never deployed.
      command:
        "PUBLIC_CART_DEMO=1 npx astro build --outDir dist-cart-demo && PUBLIC_CART_DEMO=1 npx astro preview --outDir dist-cart-demo --host 127.0.0.1 --port 4322",
      url: "http://127.0.0.1:4322",
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
  projects: [
    {
      name: "cart",
      testMatch: /cart\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:4322", ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}) },
    },
    {
      name: "chromium",
      testIgnore: /cart\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        ...(process.env.PW_CHROMIUM_PATH
          ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } }
          : {}),
      },
    },
    { name: "firefox", testIgnore: /cart\.spec\.ts/, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testIgnore: /cart\.spec\.ts/, use: { ...devices["Desktop Safari"] } },
  ],
});
