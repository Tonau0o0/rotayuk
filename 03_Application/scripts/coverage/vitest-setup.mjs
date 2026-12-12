import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll } from "vitest";

afterAll(() => {
  mkdirSync(".cov", { recursive: true });
  if (globalThis.__coverage__) writeFileSync(`.cov/vitest-${randomUUID()}.json`, JSON.stringify(globalThis.__coverage__));
});
