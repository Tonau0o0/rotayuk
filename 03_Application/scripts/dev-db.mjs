/**
 * Docker-free PostgreSQL for local development.
 *
 * Downloads (via npm) and runs a real PostgreSQL server bound to localhost:5433,
 * persisting data under ./.pgdata. Use this only when Docker is not available;
 * docker-compose.yml is the primary setup. Stop with Ctrl+C.
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const DATABASE_NAME = "rotayuk_dev";
const databaseDir = resolve(process.cwd(), ".pgdata");

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: 5433,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {},
});

async function main() {
  if (!existsSync(join(databaseDir, "PG_VERSION"))) {
    console.log("[dev-db] Initialising cluster in .pgdata ...");
    await pg.initialise();
  }

  await pg.start();

  try {
    await pg.createDatabase(DATABASE_NAME);
    console.log(`[dev-db] Created database "${DATABASE_NAME}".`);
  } catch {
    // Database already exists.
  }

  console.log(`[dev-db] PostgreSQL ready on postgresql://postgres:postgres@localhost:5433/${DATABASE_NAME}`);
  console.log("[dev-db] Press Ctrl+C to stop.");

  const shutdown = async () => {
    console.log("\n[dev-db] Stopping ...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // Keep the process alive.
  setInterval(() => {}, 1 << 30);
}

main().catch(async (error) => {
  console.error("[dev-db] Failed:", error);
  await pg.stop().catch(() => {});
  process.exit(1);
});
