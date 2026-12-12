/**
 * TC-N-06 yürütücüsü: anlık görüntü → uygulama ve PostgreSQL durdurulur → yeniden başlatılır → anlık görüntü → karşılaştır.
 * Kullanım: node scripts/persistence-run.mjs <çıktı.json>   (yerel Windows ortamı; 3300 portu)
 * PostgreSQL portu DB_PORT ile değişir (varsayılan 5433); betik o porttaki .pgdata kümesini yeniden başlatır.
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const PORT = "3300";
const DB_PORT = process.env.DB_PORT ?? "5433";
const DB = `postgresql://postgres:postgres@localhost:${DB_PORT}/rotayuk_e2e`;
const APP = `http://localhost:${PORT}`;
const PG_CTL = path.resolve("node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe");
const work = mkdtempSync(path.join(tmpdir(), "rotayuk-n06-"));
const env = { ...process.env, DATABASE_URL: `${DB}?schema=public`, AUTH_SECRET: "e2e-only-not-a-secret", AUTH_TRUST_HOST: "true", ROUTING_PROVIDER: "fallback" };

async function startApp() {
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT], { env, stdio: "ignore" });
  for (let i = 0; i < 40; i++) {
    if (await fetch(`${APP}/login`).then((r) => r.ok, () => false)) return app;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Uygulama başlamadı");
}
const stopApp = (app) => new Promise((resolve) => { app.once("exit", resolve); app.kill(); });
const pg = (...args) => execFileSync(PG_CTL, [...args, "-D", path.resolve(".pgdata"), "-w"], { stdio: "ignore" });
const snapshot = (name) => {
  const file = path.join(work, name);
  execFileSync(process.execPath, ["scripts/persistence-check.mjs", DB, APP, file], { stdio: "inherit" });
  return JSON.parse(readFileSync(file, "utf8"));
};

let app = await startApp();
const before = snapshot("once.json");
await stopApp(app);
pg("stop", "-m", "fast");
pg("start", "-l", path.join(work, "pg.log"), "-o", `-p ${DB_PORT}`);
app = await startApp();
const after = snapshot("sonra.json");
await stopApp(app);

const restarted = before.veritabaniBaslangici !== after.veritabaniBaslangici;
const same = JSON.stringify(before.tablolar) === JSON.stringify(after.tablolar) && before.apiIlanToplami === after.apiIlanToplami;
const rows = Object.values(after.tablolar).reduce((sum, t) => sum + t.satir, 0);
const actual = `Uygulama ve PostgreSQL yeniden başlatıldı (${restarted ? "başlangıç zamanı değişti" : "BAŞLANGIÇ ZAMANI DEĞİŞMEDİ"}); ${Object.keys(after.tablolar).length} tablo, ${rows} satırın içerik özeti ${same ? "aynı" : "FARKLI"}; API ilan toplamı ${before.apiIlanToplami} → ${after.apiIlanToplami}`;
writeFileSync(process.argv[2], `${JSON.stringify({ recordedAt: new Date().toISOString(), ok: restarted && same && rows > 0, actual, before, after }, null, 2)}\n`);
console.log(actual);
