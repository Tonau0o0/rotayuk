/**
 * TC-N-02 / NFR-02: 10 eş zamanlı rota isteği, 500 konaklama noktası, ≤ 1.500 km; p95 ≤ 3.000 ms.
 * A-10: kamuya açık OSRM demo sunucusuna yük uygulanmaz; sunucu ROUTING_PROVIDER=fallback ile çalışmalıdır.
 */
import http from "k6/http";
import { check } from "k6";
import { Trend } from "k6/metrics";
import { BASE_URL, pick, signIn, summaryTo } from "./session.js";

const duration = new Trend("islem_suresi", true);
export const options = {
  vus: 10,
  duration: __ENV.DURATION || "2m",
  thresholds: { islem_suresi: ["p(95)<=3000"], http_req_failed: ["rate<0.01"], checks: ["rate>0.99"] },
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
};

const ROUTES = [["İzmir", "Erzincan"], ["İstanbul", "Kayseri"], ["Isparta", "İstanbul"], ["Antalya", "Samsun"], ["Edirne", "Adana"], ["Ankara", "Van"]];

export const setup = () => ({ cookie: signIn("sofor1@rotayuk.test") });

export default function planRoute({ cookie }) {
  const [origin, destination] = pick(ROUTES);
  const body = JSON.stringify({ origin, destination, breakIntervalH: pick([1, 2, 4, 4.5]) });
  const response = http.post(`${BASE_URL}/api/routes`, body, { headers: { Cookie: cookie, "Content-Type": "application/json" } });
  duration.add(response.timings.duration);
  check(response, {
    "durum 200": (r) => r.status === 200,
    "yedek sağlayıcı": (r) => r.json("source") === "FALLBACK",
    "≤ 1.500 km": (r) => r.json("distanceKm") <= 1500,
    "mola planı var": (r) => Array.isArray(r.json("breaks")),
  });
}

export const handleSummary = summaryTo("TC-N-02");
