import type { NextConfig } from "next";

/**
 * Cache Components is intentionally disabled: every page in this MVP is
 * session-dependent and reads live capacity data, so classic dynamic
 * rendering is the simpler and more predictable model.
 */
const nextConfig: NextConfig = {
  turbopack: {
    // Pin the workspace root (a stray lockfile in a parent folder would otherwise be considered).
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
