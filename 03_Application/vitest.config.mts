import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** COVERAGE=1: üretim derlemesiyle aynı enstrümantasyon (bkz. scripts/coverage/run.mjs). */
const { coveredPath, instrument } = createRequire(import.meta.url)("./scripts/coverage/instrument.cjs");
const instrumented = process.env.COVERAGE
  ? {
      plugins: [
        {
          name: "shared-istanbul",
          enforce: "pre" as const,
          transform(code: string, id: string) {
            const file = coveredPath(id);
            return file ? { code: instrument(code, file).code, map: null } : undefined;
          },
        },
      ],
    }
  : {};
const setupFiles = process.env.COVERAGE ? ["scripts/coverage/vitest-setup.mjs"] : [];

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

/** Integration testleri uygulama veritabanına dokunmaz; ayrı `rotayuk_test` veritabanı kullanır. */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/rotayuk_test?schema=public";

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { ...instrumented, resolve: { alias }, test: { name: "unit", setupFiles, environment: "node", include: ["tests/unit/**/*.test.ts"] } },
      {
        ...instrumented,
        resolve: { alias },
        test: {
          setupFiles,
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/global-setup.ts"],
          env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL, ROUTING_PROVIDER: "fallback" },
          fileParallelism: false,
          testTimeout: 60_000,
          hookTimeout: 120_000,
        },
      },
    ],
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/generated/**", "src/components/ui/**", "src/**/*.d.ts"],
      reporter: ["text-summary", "html", "json-summary"],
      reportsDirectory: "coverage",
    },
  },
});
