/**
 * Verilen DATABASE_URL için veritabanını (yoksa) oluşturur ve migration'ları uygular.
 * Kullanım: node scripts/prepare-db.mjs <veritabanı-url>
 */
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import pg from "pg";

export async function prepareDatabase(url) {
  const name = new URL(url).pathname.slice(1);
  if (!/^\w+$/.test(name)) throw new Error(`Geçersiz veritabanı adı: ${name}`);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  admin.search = "";
  const client = new pg.Client({ connectionString: admin.href });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
  } finally {
    await client.end();
  }
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await prepareDatabase(process.argv[2] ?? process.env.DATABASE_URL);
  console.log("Veritabanı hazır.");
}
