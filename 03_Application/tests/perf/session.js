import http from "k6/http";
import { fail } from "k6";

export const BASE_URL = __ENV.BASE_URL || "http://localhost:3200";

/** Demo hesabıyla bir kez giriş yapar; sanal kullanıcılar oturum çerezini paylaşır (oturum açma süresi ölçülmez). */
export function signIn(email) {
  const { csrfToken } = http.get(`${BASE_URL}/api/auth/csrf`).json();
  http.post(`${BASE_URL}/api/auth/callback/credentials`, { csrfToken, email, password: "Rota1234" }, { redirects: 0 });
  const token = http.cookieJar().cookiesForURL(BASE_URL)["authjs.session-token"];
  if (!token) fail("Oturum açılamadı");
  return `authjs.session-token=${token[0]}`;
}

export const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

/** Özet JSON olarak 05_Dynamic_Testing/results/<SURUM> altına yazılır. */
export function summaryTo(name) {
  return (data) => {
    const value = (metric, stat) => data.metrics[metric]?.values[stat];
    const line = `${name}: ${value("http_reqs", "count")} istek, p95=${value("islem_suresi", "p(95)")?.toFixed(1)} ms, hata=${value("http_req_failed", "rate")}\n`;
    return { stdout: line, [`../05_Dynamic_Testing/results/${__ENV.SURUM || "yerel"}/${name}.json`]: JSON.stringify({ ...data, setup_data: undefined, recordedAt: new Date().toISOString() }, null, 2) };
  };
}
