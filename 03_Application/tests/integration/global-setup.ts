import type { TestProject } from "vitest/node";
import { prepareDatabase } from "../../scripts/prepare-db.mjs";

/** Ayrı test veritabanını oluşturur ve migrate eder. */
export default async function setup(project: TestProject) {
  const url = project.config.env?.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL tanımlı değil");
  await prepareDatabase(url);
}
