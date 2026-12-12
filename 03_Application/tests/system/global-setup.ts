import { execFileSync } from "node:child_process";

/** Her koşu ayrı veritabanında, temiz demo verisiyle başlar. */
export default function globalSetup() {
  const env = { ...process.env, DATABASE_URL: process.env.E2E_DATABASE_URL };
  execFileSync(process.execPath, ["scripts/prepare-db.mjs"], { env, stdio: "pipe" });
  execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"], { env, stdio: "pipe" });
}
