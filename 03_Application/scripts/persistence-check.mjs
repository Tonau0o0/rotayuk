/**
 * TC-N-06 (SRS Bölüm 7, kalıcı veri): her tablonun satır sayısı ve içerik özeti ile API'den okunan ilan
 * toplamını kaydeder. Yeniden başlatmadan önce ve sonra çalıştırılır, çıktılar karşılaştırılır.
 * Kullanım: node scripts/persistence-check.mjs <db-url> <uygulama-url> <çıktı.json>
 */
import { writeFileSync } from "node:fs";
import pg from "pg";

const [dbUrl, appUrl, output] = process.argv.slice(2);
const client = new pg.Client({ connectionString: dbUrl });
await client.connect();
const { rows: tables } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT LIKE '\\_%' ORDER BY 1");
const snapshot = {};
for (const { tablename } of tables) {
  const { rows } = await client.query(`SELECT count(*)::int AS satir, md5(coalesce(string_agg(t::text, '|' ORDER BY t.id), '')) AS ozet FROM "${tablename}" t`);
  snapshot[tablename] = rows[0];
}
const { rows: [{ started }] } = await client.query("SELECT pg_postmaster_start_time()::text AS started");
await client.end();

const cookies = new Map();
const request = async (path, options = {}) => {
  const response = await fetch(appUrl + path, { redirect: "manual", ...options, headers: { ...options.headers, Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") } });
  for (const c of response.headers.getSetCookie()) cookies.set(...c.split(";")[0].split(/=(.*)/s).slice(0, 2));
  return response;
};
const { csrfToken } = await (await request("/api/auth/csrf")).json();
await request("/api/auth/callback/credentials", { method: "POST", body: new URLSearchParams({ csrfToken, email: "yuk1@rotayuk.test", password: "Rota1234" }) });
const loads = await (await request("/api/loads")).json();

writeFileSync(output, `${JSON.stringify({ veritabaniBaslangici: started, apiIlanToplami: loads.total, tablolar: snapshot }, null, 2)}\n`);
console.log(`${output}: ${tables.length} tablo, API ilan toplamı ${loads.total}`);
