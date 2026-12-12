/**
 * NFR-02 ek ölçümü (A-10): gerçek OSRM ile aralıklı TEKİL istekler; yük testi değildir.
 * Sunucu ROUTING_PROVIDER=osrm ile çalışmalıdır. Kullanım: node scripts/measure-osrm.mjs <uygulama-url> <çıktı.json>
 */
import { writeFileSync } from "node:fs";

const [appUrl, output] = process.argv.slice(2);
const cookies = new Map();
const request = async (path, options = {}) => {
  const response = await fetch(appUrl + path, { redirect: "manual", ...options, headers: { ...options.headers, Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") } });
  for (const c of response.headers.getSetCookie()) cookies.set(...c.split(";")[0].split(/=(.*)/s).slice(0, 2));
  return response;
};
const { csrfToken } = await (await request("/api/auth/csrf")).json();
await request("/api/auth/callback/credentials", { method: "POST", body: new URLSearchParams({ csrfToken, email: "sofor1@rotayuk.test", password: "Rota1234" }) });

const results = [];
for (const [origin, destination] of [["Isparta", "İstanbul"], ["İstanbul", "Kayseri"], ["Antalya", "Samsun"], ["Ankara", "Van"], ["İzmir", "Erzincan"]]) {
  const started = performance.now();
  const response = await request("/api/routes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ origin, destination, breakIntervalH: 4 }) });
  const route = await response.json();
  results.push({ route: `${origin} → ${destination}`, status: response.status, source: route.source, km: Math.round(route.distanceKm), ms: Math.round(performance.now() - started) });
  await new Promise((resolve) => setTimeout(resolve, 3000));
}
writeFileSync(output, `${JSON.stringify(results, null, 2)}\n`);
console.table(results);
