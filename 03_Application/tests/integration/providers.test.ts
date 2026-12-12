import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, createUser, resetDatabase } from "./helpers";
import { PATCH as reviewRadar } from "@/app/api/admin/radar-points/[id]/route";
import { GET as mockRadar, PUT as setMockRadar } from "@/app/api/mock/radar/route";
import { POST as postRadarReport } from "@/app/api/radar-reports/route";
import { POST as postRoute } from "@/app/api/routes/route";
import { FALLBACK_RADAR_WARNING } from "@/lib/domain/radar";
import { prisma } from "@/lib/db";
import { syntheticRestStops } from "@/lib/geo/synthetic-data";
import { resolveRadars } from "@/server/providers/radar";
import { FALLBACK_ROUTE_NOTICE } from "@/server/providers/routing";
import { apiHandler } from "@/server/http";

/** Yanıtı ve gecikmesi belirlenebilen gerçek bir HTTP sunucusu: hata enjeksiyonu ağ üzerinden yapılır. */
let server: Server | undefined;
async function fakeService(respond: { status?: number; delayMs?: number; body?: unknown }): Promise<string> {
  const created = createServer((_req, res) => {
    setTimeout(() => {
      res.writeHead(respond.status ?? 200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(respond.body ?? {}));
    }, respond.delayMs ?? 0);
  });
  server = created;
  await new Promise<void>((resolve) => created.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(created.address() as AddressInfo).port}`;
}
/** Dinleyeni olmayan port: bağlantı reddi */
const DEAD_SERVICE = "http://127.0.0.1:59999";

beforeEach(async () => {
  await resetDatabase();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  server?.closeAllConnections();
  server?.close();
  server = undefined;
});

async function seedCommunity() {
  const point = { type: "FIXED_RADAR", lat: 38.75, lng: 30.54 } as const;
  await prisma.radarPoint.createMany({
    data: [{ ...point, status: "VERIFIED", description: "doğrulanmış" }, { ...point, status: "PENDING" }, { ...point, status: "REJECTED" }],
  });
}
const external = { points: [{ id: "x1", type: "CHECKPOINT", lat: 39, lng: 30 }] };

describe("TC-I-09 NFR-05/FR-08 radar servisi hata toleransı", () => {
  it("servis erişilebilirken harici veri kullanılır", async () => {
    vi.stubEnv("RADAR_API_URL", await fakeService({ body: external }));
    expect(await resolveRadars()).toMatchObject({ source: "EXTERNAL", notice: null, radars: [{ id: "x1", speedLimit: null }] });
  });
  it("BUG-05: harici servis çalışırken de yönetici onaylı topluluk bildirimi rotada görünür", async () => {
    // UAT-04 verisi: simülasyon konumundan yapılan bildirim, rota üzerinde
    const point = { lat: 39.88545, lng: 32.61191 };
    const coordinates = [[32.5, 39.9], [point.lng, point.lat], [32.8, 39.8]];
    vi.stubEnv("ROUTING_PROVIDER", "osrm");
    const fake = await fakeService({ body: { ...external, routes: [{ distance: 30_000, duration: 1_800, geometry: { coordinates } }] } });
    vi.stubEnv("OSRM_BASE_URL", fake);
    vi.stubEnv("RADAR_API_URL", fake);
    const [carrier, admin] = [await createUser("CARRIER"), await createUser("ADMIN")];
    const plan = async () => (await call(postRoute, carrier, { body: { origin: "İstanbul", destination: "Kayseri", breakIntervalH: 4 } })).body;
    const report = await call(postRadarReport, carrier, { body: { type: "FIXED_RADAR", ...point } });
    expect(await plan()).toMatchObject({ source: "OSRM", radarSource: "EXTERNAL", radars: [] });
    await call(reviewRadar, admin, { params: { id: report.body.id }, body: { status: "VERIFIED" } });
    expect(await plan()).toMatchObject({ radarSource: "EXTERNAL", radarNotice: null, radars: [{ id: report.body.id }] });
    await call(reviewRadar, admin, { params: { id: report.body.id }, body: { status: "REJECTED" } });
    expect((await plan()).radars).toEqual([]);
  });
  it("topluluk sorgusu hata verirse rota 200 döner: harici radarlar, bilgi notu ve günlük kaydı", async () => {
    const coordinates = [[30, 38.9], [30, 39], [30, 39.1]];
    const fake = await fakeService({ body: { ...external, routes: [{ distance: 30_000, duration: 1_800, geometry: { coordinates } }] } });
    vi.stubEnv("ROUTING_PROVIDER", "osrm");
    vi.stubEnv("OSRM_BASE_URL", fake);
    vi.stubEnv("RADAR_API_URL", fake);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const carrier = await createUser("CARRIER");
    await prisma.$executeRawUnsafe('ALTER TABLE "RadarPoint" RENAME TO "RadarPoint_gizli"');
    try {
      const response = await call(postRoute, carrier, { body: { origin: "İstanbul", destination: "Kayseri", breakIntervalH: 4 } });
      expect(response).toMatchObject({ status: 200, body: { source: "OSRM", radarSource: "EXTERNAL", radars: [{ id: "x1" }] } });
      expect(response.body.radarNotice).toBe("Topluluk radar bildirimleri geçici olarak alınamadı, yalnız harici radar verisi gösteriliyor");
      expect(response.raw).not.toContain("RadarPoint");
      expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("Topluluk"), expect.anything());
    } finally {
      await prisma.$executeRawUnsafe('ALTER TABLE "RadarPoint_gizli" RENAME TO "RadarPoint"');
    }
  });
  it("6 sn gecikmede ≈ 5 sn'de yedek katmana geçer", async () => {
    await seedCommunity();
    vi.stubEnv("RADAR_API_URL", await fakeService({ delayMs: 6_000, body: external }));
    const started = performance.now();
    const result = await resolveRadars();
    const elapsed = performance.now() - started;
    expect(result).toMatchObject({ source: "COMMUNITY", notice: FALLBACK_RADAR_WARNING });
    expect(result.radars.map((r) => r.description)).toEqual(["doğrulanmış"]);
    expect(elapsed).toBeGreaterThan(4_900);
    expect(elapsed).toBeLessThan(5_500);
  });
  it.each([
    ["HTTP 503", () => fakeService({ status: 503 })],
    ["HTTP 500", () => fakeService({ status: 500 })],
    ["bağlantı reddi", async () => DEAD_SERVICE],
    ["bozuk yanıt", () => fakeService({ body: { points: "?" } })],
    ["adres tanımsız", async () => ""],
  ])("%s → yalnız doğrulanmış topluluk noktaları + birebir uyarı", async (_, url) => {
    await seedCommunity();
    vi.stubEnv("RADAR_API_URL", await url());
    const result = await resolveRadars();
    expect(result.notice).toBe("Canlı trafik verisi geçici olarak alınamadı, yerel veriler gösteriliyor");
    expect(result.radars).toHaveLength(1);
  });
  it("sahte radar servisi: kapalıyken 404, açıkken veri ve enjekte edilen hata", async () => {
    vi.stubEnv("ENABLE_MOCK_RADAR", "false");
    expect((await call(mockRadar, null)).status).toBe(404);
    vi.stubEnv("ENABLE_MOCK_RADAR", "true");
    expect((await call(mockRadar, null)).body.points).toHaveLength(120);
    expect((await call(mockRadar, null, { query: { status: "503" } })).status).toBe(503);
    expect((await call(setMockRadar, null, { body: { status: 503, delayMs: 10 } })).status).toBe(200);
    expect((await call(mockRadar, null)).status).toBe(503);
    await call(setMockRadar, null, { body: {} });
    expect((await call(mockRadar, null)).status).toBe(200);
  });
  it("topluluk bildirimi yönetici doğrulayana kadar kullanılmaz", async () => {
    vi.stubEnv("RADAR_API_URL", DEAD_SERVICE);
    const [carrier, admin] = [await createUser("CARRIER"), await createUser("ADMIN")];
    const report = await call(postRadarReport, carrier, { body: { type: "CHECKPOINT", lat: 39, lng: 31, description: "Gişe çıkışı" } });
    expect(report).toMatchObject({ status: 201, body: { status: "PENDING" } });
    expect((await resolveRadars()).radars).toHaveLength(0);
    const params = { id: report.body.id };
    expect((await call(reviewRadar, carrier, { params, body: { status: "VERIFIED" } })).status).toBe(403);
    expect((await call(reviewRadar, admin, { params, body: { status: "VERIFIED" } })).status).toBe(200);
    expect((await resolveRadars()).radars).toHaveLength(1);
  });
});

describe("TC-I-10 FR-07/NFR-05 rota sağlayıcısı hata toleransı", () => {
  const body = { origin: "Isparta", destination: "İstanbul", breakIntervalH: 2 };
  beforeEach(async () => {
    vi.stubEnv("ROUTING_PROVIDER", "osrm");
    vi.stubEnv("RADAR_API_URL", DEAD_SERVICE);
    await prisma.restStop.createMany({ data: syntheticRestStops(500) });
  });

  it.each([
    ["erişilemez", async () => DEAD_SERVICE],
    ["HTTP 503", () => fakeService({ status: 503 })],
    ["zaman aşımı (6 sn)", () => fakeService({ delayMs: 6_000 })],
    ["rota bulunamadı", () => fakeService({ body: { routes: [] } })],
  ])("OSRM %s → 200, yedek rota ve planlanmış molalar", async (_, url) => {
    vi.stubEnv("OSRM_BASE_URL", await url());
    const carrier = await createUser("CARRIER");
    const started = performance.now();
    const response = await call(postRoute, carrier, { body });
    expect(performance.now() - started).toBeLessThan(6_000);
    expect(response).toMatchObject({ status: 200, body: { source: "FALLBACK", routeNotice: FALLBACK_ROUTE_NOTICE, radarSource: "COMMUNITY" } });
    const { breaks, drivingMinutes, totalMinutes } = response.body;
    expect(breaks).toHaveLength(Math.ceil(drivingMinutes / 120) - 1);
    expect(breaks.every((b: { stop: unknown; durationMinutes: number }) => b.stop && b.durationMinutes >= 45)).toBe(true);
    expect(totalMinutes).toBeCloseTo(drivingMinutes + breaks.length * 45, 6);
  });
  it("OSRM yanıtı kullanılır: mesafe, süre ve radar eşlemesi", async () => {
    const coordinates = [[30, 38], [30, 39], [30, 40]];
    await prisma.radarPoint.createMany({ data: [38.5, 45].map((lat) => ({ type: "FIXED_RADAR" as const, lat, lng: 30, status: "VERIFIED" as const })) });
    vi.stubEnv("OSRM_BASE_URL", await fakeService({ body: { routes: [{ distance: 222_000, duration: 10_800, geometry: { coordinates } }] } }));
    const response = await call(postRoute, await createUser("CARRIER"), { body: { ...body, origin: { lat: 38, lng: 30 } } });
    expect(response.body).toMatchObject({ source: "OSRM", routeNotice: null, distanceKm: 222, drivingMinutes: 180, breaks: [{ atDrivingMinutes: 120 }] });
    expect(response.body.radars).toHaveLength(1);
  });
  it("geçersiz mola aralığı 400 ve geçerli aralık bildirimi; yük sahibi 403", async () => {
    const carrier = await createUser("CARRIER");
    for (const breakIntervalH of [0.5, 5]) {
      const response = await call(postRoute, carrier, { body: { ...body, breakIntervalH } });
      expect(response.status).toBe(400);
      expect(response.body.error.fields.breakIntervalH[0]).toContain("1,0–4,5 saat");
    }
    expect((await call(postRoute, await createUser("SHIPPER"), { body })).status).toBe(403);
  });
});

describe("TC-I-13 SRS Bölüm 7: beklenmeyen hata yanıtı", () => {
  it("500 standart JSON; yığın izi ve iç mesaj sızmaz, günlüğe yazılır", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = apiHandler(async () => {
      throw new Error("gizli-veritabani-parolasi");
    });
    const response = await call(failing, null);
    expect(response).toMatchObject({ status: 500, body: { error: { code: "INTERNAL", message: "Beklenmeyen bir hata oluştu." } } });
    expect(Object.keys(response.body.error)).toEqual(["code", "message"]);
    expect(response.raw).not.toMatch(/gizli|\.ts|stack/);
    expect(log).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ message: "gizli-veritabani-parolasi" }));
  });
  it("gerçek veritabanı hatası da sızdırılmaz", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const carrier = await createUser("CARRIER");
    await prisma.$executeRawUnsafe('ALTER TABLE "RestStop" RENAME TO "RestStop_gizli"');
    try {
      const response = await call(postRoute, carrier, { body: { origin: "Isparta", destination: "Konya", breakIntervalH: 2 } });
      expect(response.status).toBe(500);
      expect(response.raw).not.toContain("RestStop");
    } finally {
      await prisma.$executeRawUnsafe('ALTER TABLE "RestStop_gizli" RENAME TO "RestStop"');
    }
  });
  it("bozuk JSON gövde 400", async () => {
    const response = await call(postRoute, await createUser("CARRIER"), { rawBody: "{bozuk" });
    expect(response).toMatchObject({ status: 400, body: { error: { code: "BAD_REQUEST" } } });
  });
});
