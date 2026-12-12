import { defineConfig } from "@playwright/test";

/**
 * System testleri üretim derlemesine (`npm run build`) karşı, ayrı `rotayuk_e2e` veritabanıyla çalışır.
 * Rota sağlayıcısı yedek (ağsız) moddadır; radar için depo içi sahte servis kullanılır (A-03, A-10).
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;
process.env.E2E_DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5433/rotayuk_e2e?schema=public";

export default defineConfig({
  testDir: "tests/system",
  outputDir: "test-results/artifacts",
  globalSetup: "./tests/system/global-setup.ts",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/system.json" }]],
  use: {
    baseURL: BASE_URL,
    // Kurulu Chrome kullanılır; ek tarayıcı indirilmez. PW_CHANNEL="" ile Playwright Chromium'a geçilir.
    channel: process.env.PW_CHANNEL ?? "chrome",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `${BASE_URL}/login`,
    stderr: process.env.E2E_SERVER_LOG ? "pipe" : "ignore",
    timeout: 60_000,
    env: {
      DATABASE_URL: process.env.E2E_DATABASE_URL,
      AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-only-not-a-secret",
      AUTH_TRUST_HOST: "true",
      ROUTING_PROVIDER: "fallback",
      RADAR_API_URL: `${BASE_URL}/api/mock/radar`,
      ENABLE_MOCK_RADAR: "true",
      ...(process.env.COVERAGE ? { NODE_OPTIONS: "--import ./scripts/coverage/server-hook.mjs" } : {}),
    },
  },
});
