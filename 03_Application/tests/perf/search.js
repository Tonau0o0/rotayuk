/**
 * TC-N-01 / NFR-01: 20 eş zamanlı kullanıcı, 1.000 ilan, 5 dakika; arama yanıtı p95 ≤ 2.000 ms.
 * İsteklerin yarısı kullanıcının gördüğü HTML sayfasına, yarısı JSON API'ye gider.
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";
import { BASE_URL, pick, signIn, summaryTo } from "./session.js";

const duration = new Trend("islem_suresi", true);
export const options = {
  vus: 20,
  duration: __ENV.DURATION || "5m",
  thresholds: { islem_suresi: ["p(95)<=2000"], http_req_failed: ["rate<0.01"], checks: ["rate>0.99"] },
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
};

const CITIES = ["Isparta", "İstanbul", "Ankara", "İzmir", "Konya", "Antalya", "Bursa", "Adana", "Samsun", "Van"];
const FILTERS = {
  from: () => pick(CITIES),
  to: () => pick(CITIES),
  bodyType: () => pick(["FRIGORIFIK", "TENTELI", "DAMPERLI", "ADR", "ACIK"]),
  minRating: () => pick([1, 2, 3, 4]),
  minTon: () => pick([1, 5, 10]),
  maxTon: () => pick([15, 25, 40]),
};

/** 0–3 rastgele filtre: filtresiz, tekli ve birleşik aramalar */
function randomQuery() {
  const keys = Object.keys(FILTERS).sort(() => Math.random() - 0.5).slice(0, Math.floor(Math.random() * 4));
  return keys.map((k) => `${k}=${encodeURIComponent(FILTERS[k]())}`).join("&");
}

export const setup = () => ({ cookie: signIn("sofor1@rotayuk.test") });

export default function search({ cookie }) {
  const path = pick(["/loads", "/vehicle-listings", "/api/loads", "/api/vehicle-listings"]);
  const response = http.get(`${BASE_URL}${path}?${randomQuery()}`, { headers: { Cookie: cookie }, redirects: 0, tags: { name: path } });
  duration.add(response.timings.duration, { yol: path });
  check(response, {
    "durum 200": (r) => r.status === 200,
    "sonuç içerir": (r) => (path.startsWith("/api") ? Array.isArray(r.json("items")) : /ilan bulundu|ilan bulunamadı/.test(r.body)),
  });
  sleep(0.5 + Math.random());
}

export const handleSummary = summaryTo("TC-N-01");
