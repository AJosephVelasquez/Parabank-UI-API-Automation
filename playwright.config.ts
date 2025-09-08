import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 40 * 1000,
  expect: {
    timeout: 5 * 1000,
  },
  reporter: [["html"], ["allure-playwright"]],
  projects: [
    {
      name: "chromium",
      use: {
        baseURL: "https://parabank.parasoft.com",
        ...devices["Desktop Chrome"],
        headless: false,
        screenshot: "on",
        trace: "retain-on-failure",
      },
    },
    {
      name: "firefox",
      use: {
        baseURL: "https://parabank.parasoft.com",
        ...devices["Desktop Firefox"],
        headless: false,
        screenshot: "on",
        trace: "retain-on-failure",
      },
    },
    {
      name: "webkit",
      use: {
        baseURL: "https://parabank.parasoft.com",
        ...devices["Desktop Safari"],
        headless: false,
        screenshot: "on",
        trace: "retain-on-failure",
      },
    },
  ],
});
