import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", trace: "off" },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3100/login/",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
