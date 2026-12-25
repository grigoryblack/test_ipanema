import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: {
    baseURL: process.env.E2E_URL ?? "http://127.0.0.1:18080",
    timezoneId: "Europe/Moscow",
    locale: "ru-RU",
  },
  expect: { timeout: 7000 },
});
