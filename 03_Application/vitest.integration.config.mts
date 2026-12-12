import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Integration tests hit a real PostgreSQL (DATABASE_URL from .env). */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["dotenv/config"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
