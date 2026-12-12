import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Fallback keeps `prisma generate` working on a fresh clone without .env
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5433/rotayuk_dev",
  },
});
