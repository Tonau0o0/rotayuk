import type { NextConfig } from "next";

/** Yalnız kapsam ölçümünde (COVERAGE=1) kaynak dosyalar Istanbul ile enstrümante edilir. */
const coverageRules = process.env.COVERAGE
  ? Object.fromEntries(["*.ts", "*.tsx"].map((glob) => [glob, { condition: { path: /(^|[\\/])src[\\/]/ }, loaders: [`${process.cwd()}/scripts/coverage/instrument.cjs`] }]))
  : {};

/** Tüm sayfalar oturuma bağlı ve canlı veri okur; bu yüzden klasik dinamik işleme kullanılır. */
const nextConfig: NextConfig = {
  turbopack: {
    // Üst klasörlerdeki olası lockfile dikkate alınmasın diye kök sabitlenir.
    root: process.cwd(),
    rules: {
      ...coverageRules,
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
