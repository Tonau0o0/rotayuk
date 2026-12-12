import { beforeEach, describe, expect, it } from "vitest";
import { call, createShipment, createUser, DELIVERY_CODE, fromNow, HOUR, resetDatabase, statusOf } from "./helpers";
import { POST as cancel } from "@/app/api/shipments/[id]/cancel/route";
import { POST as postDelay } from "@/app/api/shipments/[id]/delays/route";
import { POST as renewCode } from "@/app/api/shipments/[id]/code/route";
import { POST as deliver } from "@/app/api/shipments/[id]/deliver/route";
import { GET as getLocation, POST as postLocation } from "@/app/api/shipments/[id]/location/route";
import { POST as postReview } from "@/app/api/shipments/[id]/reviews/route";
import { GET as getShipment } from "@/app/api/shipments/[id]/route";
import { POST as start } from "@/app/api/shipments/[id]/start/route";
import { POST as cancelLoad } from "@/app/api/loads/[id]/cancel/route";
import { prisma } from "@/lib/db";
import { lockLoad } from "@/server/services/db-types";
import { completeIfDue, listShipments } from "@/server/services/shipment-service";

beforeEach(resetDatabase);

const POSITION = { lat: 38.75, lng: 30.54 };
const notificationsOf = (userId: string) => prisma.notification.findMany({ where: { userId } });

describe("TC-I-05 FR-10/BR-03 teslim kodu akışı", () => {
  it("yanlış kod YOLDA bırakır, doğru kod teslim eder, kod tekrar kullanılamaz", async () => {
    const { carrier, shipper, load, params } = await createShipment("YOLDA");
    const wrong = await call(deliver, carrier, { params, body: { code: "654321" } });
    expect(wrong).toMatchObject({ status: 422, body: { error: { code: "INVALID_DELIVERY_CODE", details: { remainingAttempts: 4 } } } });
    expect(wrong.raw).not.toContain(DELIVERY_CODE);
    expect(await statusOf(load.id)).toBe("YOLDA");
    expect((await call(deliver, shipper, { params, body: { code: DELIVERY_CODE } })).status).toBe(403);
    expect((await call(deliver, await createUser("CARRIER"), { params, body: { code: DELIVERY_CODE } })).status).toBe(403);
    expect((await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } })).status).toBe(200);
    expect(await statusOf(load.id)).toBe("TESLIM_EDILDI");
    expect((await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } })).status).toBe(409);
    expect((await notificationsOf(shipper.id)).map((n) => n.type)).toEqual(["SHIPMENT_DELIVERED"]);
  });
  it.each(["12345", "1234567", "12345a"])("biçimi bozuk kod 400 (%s) ve deneme hakkı yemez", async (code) => {
    const { carrier, shipment, params } = await createShipment("YOLDA");
    expect((await call(deliver, carrier, { params, body: { code } })).status).toBe(400);
    expect((await prisma.shipment.findUniqueOrThrow({ where: { id: shipment.id } })).failedCodeAttempts).toBe(0);
  });
  it("kaba kuvvet: 5 yanlışta kilitlenir, doğru kod da reddedilir, yük sahibine bildirim gider", async () => {
    const { carrier, shipper, load, params } = await createShipment("YOLDA");
    const codes: string[] = [];
    for (let i = 0; i < 5; i++) codes.push((await call(deliver, carrier, { params, body: { code: `00000${i}` } })).body.error.code);
    expect(codes).toEqual([...Array(4).fill("INVALID_DELIVERY_CODE"), "DELIVERY_CODE_LOCKED"]);
    const locked = await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } });
    expect(locked).toMatchObject({ status: 409, body: { error: { code: "DELIVERY_CODE_LOCKED" } } });
    expect(await statusOf(load.id)).toBe("YOLDA");
    expect((await notificationsOf(shipper.id)).filter((n) => n.type === "DELIVERY_CODE_LOCKED")).toHaveLength(1);
  });
  it("eşzamanlı 10 yanlış deneme sayacı atlatamaz", async () => {
    const { carrier, shipment, params } = await createShipment("YOLDA");
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => call(deliver, carrier, { params, body: { code: `10000${i}` } })));
    expect(results.filter((r) => r.status === 422)).toHaveLength(4);
    expect((await prisma.shipment.findUniqueOrThrow({ where: { id: shipment.id } })).failedCodeAttempts).toBe(5);
  });
  it("yola çıkış: yalnız ilgili taşıyıcı ve yalnız ESLESTI iken; ESLESTI iken teslim 409", async () => {
    const { carrier, shipper, load, params } = await createShipment("ESLESTI");
    expect((await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } })).status).toBe(409);
    expect((await call(start, await createUser("CARRIER"), { params })).status).toBe(403);
    expect((await call(start, shipper, { params })).status).toBe(403);
    expect((await call(start, carrier, { params })).status).toBe(200);
    expect(await statusOf(load.id)).toBe("YOLDA");
    expect((await call(start, carrier, { params })).status).toBe(409);
  });
});

describe("TC-I-16 CR-01 kilitlenen teslim kodunu yenileme", () => {
  const lock = async (shipment: { id: string }) => prisma.shipment.update({ where: { id: shipment.id }, data: { failedCodeAttempts: 5 } });
  const codeOf = async (id: string) => (await prisma.shipment.findUniqueOrThrow({ where: { id } })).deliveryCode;

  it("yük sahibi yeniler: eski kod geçersiz, yeni kod teslim eder; kod yanıtta ve bildirimde yer almaz", async () => {
    const { carrier, shipper, shipment, load, params } = await createShipment("YOLDA");
    await lock(shipment);
    const renewed = await call(renewCode, shipper, { params });
    const code = await codeOf(shipment.id);
    expect(renewed.status).toBe(200);
    expect(renewed.raw).not.toContain(code);
    expect(code).not.toBe(DELIVERY_CODE);
    const [notice] = await notificationsOf(carrier.id);
    expect(notice.type).toBe("DELIVERY_CODE_RENEWED");
    expect(notice.message).not.toContain(code);
    expect((await call(getShipment, carrier, { params })).raw).not.toContain(code);
    expect((await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } })).status).toBe(422);
    expect((await call(deliver, carrier, { params, body: { code } })).status).toBe(200);
    expect(await statusOf(load.id)).toBe("TESLIM_EDILDI");
  });
  it("taşıyıcı, başka yük sahibi ve anonim yenileyemez; kilitli değilken 409", async () => {
    const { carrier, shipper, shipment, params } = await createShipment("YOLDA");
    expect((await call(renewCode, shipper, { params })).status).toBe(409);
    await lock(shipment);
    expect((await call(renewCode, carrier, { params })).status).toBe(403);
    expect((await call(renewCode, await createUser("SHIPPER"), { params })).status).toBe(403);
    expect((await call(renewCode, null, { params })).status).toBe(401);
    expect(await codeOf(shipment.id)).toBe(DELIVERY_CODE);
  });
  it("en çok 3 yenileme; eşzamanlı isteklerden yalnız biri geçer; teslimden sonra yenilenemez", async () => {
    const { shipper, shipment, params } = await createShipment("YOLDA");
    await lock(shipment);
    const race = await Promise.all([1, 2, 3].map(() => call(renewCode, shipper, { params })));
    expect(race.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    for (const expected of [200, 200, 409]) {
      await lock(shipment);
      expect((await call(renewCode, shipper, { params })).status).toBe(expected);
    }
    const delivered = await createShipment("TESLIM_EDILDI");
    await lock(delivered.shipment);
    expect((await call(renewCode, delivered.shipper, { params: delivered.params })).status).toBe(409);
  });
});

describe("TC-I-06 FR-09/BR-06/NFR-04 konum erişim matrisi", () => {
  it("yalnız YOLDA iken ve ilgili yük sahibine 200; teslim sonrası 403", async () => {
    const { shipper, carrier, params } = await createShipment("YOLDA");
    expect((await call(getLocation, shipper, { params })).body).toEqual({ location: null });
    expect((await call(postLocation, carrier, { params, body: POSITION })).status).toBe(201);
    const own = await call(getLocation, shipper, { params });
    expect(own).toMatchObject({ status: 200, body: { location: { ...POSITION, recordedAt: expect.any(String) } } });

    const denied = [await createUser("SHIPPER"), carrier, await createUser("CARRIER"), await createUser("ADMIN")];
    for (const user of denied) {
      const response = await call(getLocation, user, { params });
      expect(response.status).toBe(403);
      expect(response.raw).not.toContain('"lat"');
    }
    expect((await call(getLocation, null, { params })).status).toBe(401);
    expect((await call(getLocation, shipper, { params: { id: "yok" } })).status).toBe(403);

    await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } });
    expect((await call(getLocation, shipper, { params })).status).toBe(403);
    expect((await call(postLocation, carrier, { params, body: POSITION })).status).toBe(409);
  });
  it("ESLESTI iken okuma 403, yazma 409; başka taşıyıcı ve yük sahibi yazamaz", async () => {
    const { shipper, carrier, params } = await createShipment("ESLESTI");
    expect((await call(getLocation, shipper, { params })).status).toBe(403);
    expect((await call(postLocation, carrier, { params, body: POSITION })).status).toBe(409);
    expect((await call(postLocation, await createUser("CARRIER"), { params, body: POSITION })).status).toBe(403);
    expect((await call(postLocation, shipper, { params, body: POSITION })).status).toBe(403);
    expect((await call(postLocation, null, { params, body: POSITION })).status).toBe(401);
  });
  it("geçersiz koordinat 400 ve kayıt yok", async () => {
    const { carrier, params } = await createShipment("YOLDA");
    const response = await call(postLocation, carrier, { params, body: { lat: 90.0001, lng: 181 } });
    expect(Object.keys(response.body.error.fields)).toEqual(["lat", "lng"]);
    expect(await prisma.locationPing.count()).toBe(0);
  });
});

describe("TC-I-07 FR-11/BR-05 puanlama", () => {
  const rating = async (id: string) => prisma.user.findUniqueOrThrow({ where: { id }, select: { ratingAvg: true, ratingCount: true } });

  it("erken 409, geçerli 201, mükerrer 409; iki taraf puanlayınca TAMAMLANDI", async () => {
    const { shipper, carrier, load, params } = await createShipment("YOLDA");
    await prisma.user.update({ where: { id: carrier.id }, data: { ratingAvg: 3, ratingCount: 1 } });
    const early = await call(postReview, shipper, { params, body: { rating: 5 } });
    expect(early).toMatchObject({ status: 409, body: { error: { code: "REVIEW_TOO_EARLY" } } });
    await call(deliver, carrier, { params, body: { code: DELIVERY_CODE } });

    const first = await call(postReview, shipper, { params, body: { rating: 5, comment: "Teşekkürler" } });
    expect(first).toMatchObject({ status: 201, body: { targetRatingAvg: 4, completed: false } });
    expect(await rating(carrier.id)).toEqual({ ratingAvg: 4, ratingCount: 2 });
    expect(await statusOf(load.id)).toBe("TESLIM_EDILDI");

    const duplicate = await call(postReview, shipper, { params, body: { rating: 1 } });
    expect(duplicate).toMatchObject({ status: 409, body: { error: { code: "REVIEW_DUPLICATE" } } });
    expect((await call(postReview, await createUser("SHIPPER"), { params, body: { rating: 1 } })).status).toBe(403);
    expect((await call(postReview, carrier, { params, body: { rating: 6 } })).status).toBe(400);

    expect((await call(postReview, carrier, { params, body: { rating: 4 } })).body.completed).toBe(true);
    expect(await rating(shipper.id)).toEqual({ ratingAvg: 4, ratingCount: 1 });
    expect(await statusOf(load.id)).toBe("TAMAMLANDI");
    expect((await call(getShipment, shipper, { params })).body.reviews).toHaveLength(2);
  });
  it("eşzamanlı mükerrer puanlardan yalnız biri kaydedilir", async () => {
    const { shipper, carrier, params } = await createShipment("TESLIM_EDILDI");
    const results = await Promise.all([1, 2, 3].map(() => call(postReview, shipper, { params, body: { rating: 5 } })));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(await rating(carrier.id)).toEqual({ ratingAvg: 5, ratingCount: 1 });
  });
  it("A-01: teslimden 7 gün sonra kendiliğinden TAMAMLANDI; puanlamamış taraf yine puanlayabilir", async () => {
    const { shipper, carrier, load, params } = await createShipment("TESLIM_EDILDI", { deliveredAt: fromNow(-7 * 24 * HOUR) });
    const fresh = await createShipment("TESLIM_EDILDI", { deliveredAt: fromNow(-6 * 24 * HOUR) });
    expect((await call(getShipment, shipper, { params })).body.status).toBe("TAMAMLANDI");
    expect((await listShipments(fresh.shipper))[0].status).toBe("TESLIM_EDILDI");
    expect((await call(postReview, carrier, { params, body: { rating: 5 } })).status).toBe(201);
    expect(await statusOf(load.id)).toBe("TAMAMLANDI");
  });
  it("tamamlama tek kez yazılır: eski veriyle gelen ikinci çağrı completedAt'i ezmez", async () => {
    const { shipment, load } = await createShipment("TESLIM_EDILDI", { deliveredAt: fromNow(-8 * 24 * HOUR) });
    const stale = await prisma.shipment.findUniqueOrThrow({ where: { id: shipment.id }, include: { load: true } });
    const first = new Date();
    expect(await completeIfDue(prisma, stale, 0, first)).toBe(true);
    expect(await completeIfDue(prisma, stale, 0, fromNow(HOUR))).toBe(true);
    expect((await prisma.shipment.findUniqueOrThrow({ where: { id: shipment.id } })).completedAt).toEqual(first);
    expect(await statusOf(load.id)).toBe("TAMAMLANDI");
  });
  it("sevkiyat listesi süresi dolanları tamamlar; yönetici tümünü görür", async () => {
    const { shipper } = await createShipment("TESLIM_EDILDI", { deliveredAt: fromNow(-8 * 24 * HOUR) });
    await createShipment("ESLESTI");
    expect((await listShipments(shipper)).map((s) => s.status)).toEqual(["TAMAMLANDI"]);
    expect(await listShipments(await createUser("ADMIN"))).toHaveLength(2);
  });
});

describe("TC-I-08 BR-04 iptal zaman kısıtı", () => {
  it.each([
    ["3 saat kala yük sahibi", 3, "shipper", 200],
    ["3 saat kala taşıyıcı", 3, "carrier", 200],
    ["1 saat kala yük sahibi", 1, "shipper", 409],
    ["1 saat kala taşıyıcı", 1, "carrier", 409],
    ["1 saat kala yönetici", 1, "admin", 200],
  ] as const)("%s → %s", async (_, hours, who, expected) => {
    const s = await createShipment("ESLESTI", { loadingAt: fromNow(hours * HOUR) });
    const actor = who === "admin" ? await createUser("ADMIN") : s[who];
    expect((await call(cancel, actor, { params: s.params, body: { reason: "Test" } })).status).toBe(expected);
    expect(await statusOf(s.load.id)).toBe(expected === 200 ? "IPTAL_EDILDI" : "ESLESTI");
  });
  it("YOLDA: taraf 409, yönetici acil iptal 200; teslimden sonra yönetici de iptal edemez", async () => {
    const moving = await createShipment("YOLDA");
    const admin = await createUser("ADMIN");
    expect((await call(cancel, moving.shipper, { params: moving.params })).status).toBe(409);
    expect((await call(cancel, admin, { params: moving.params, body: { reason: "Kaza" } })).status).toBe(200);
    expect((await call(getShipment, moving.shipper, { params: moving.params })).body).toMatchObject({ status: "IPTAL_EDILDI", cancelReason: "Kaza" });
    expect((await notificationsOf(moving.carrier.id)).map((n) => n.type)).toEqual(["SHIPMENT_CANCELLED"]);
    const delivered = await createShipment("TESLIM_EDILDI");
    expect((await call(cancel, admin, { params: delivered.params })).status).toBe(409);
  });
  it("kilit beklerken 2 saat eşiği geçilirse taraf iptali reddedilir", async () => {
    const s = await createShipment("ESLESTI", { loadingAt: fromNow(2 * HOUR + 1500) });
    let pending!: ReturnType<typeof call>;
    await prisma.$transaction(async (tx) => {
      await lockLoad(tx, s.load.id);
      pending = call(cancel, s.shipper, { params: s.params, body: {} });
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }, { timeout: 10_000 });
    expect((await pending).status).toBe(409);
    expect(await statusOf(s.load.id)).toBe("ESLESTI");
  });
  it("ilgisiz kullanıcı 403; eşleşmiş yük ilan iptaliyle aşılamaz", async () => {
    const s = await createShipment("ESLESTI", { loadingAt: fromNow(HOUR) });
    expect((await call(cancel, await createUser("SHIPPER"), { params: s.params })).status).toBe(403);
    expect((await call(cancelLoad, s.shipper, { params: { id: s.load.id } })).status).toBe(409);
    expect(await statusOf(s.load.id)).toBe("ESLESTI");
  });
});

describe("TC-I-11 FR-12 gecikme bildirimi", () => {
  const body = { reason: "ARIZA", minutes: 90 };
  it("YOLDA iken 201; yük sahibine zaman damgalı bildirim", async () => {
    const { carrier, shipper, params } = await createShipment("YOLDA");
    expect((await call(postDelay, carrier, { params, body })).status).toBe(201);
    const detail = await call(getShipment, shipper, { params });
    expect(detail.body.delays).toEqual([{ id: expect.any(String), ...body, createdAt: expect.any(String) }]);
    const [note] = await notificationsOf(shipper.id);
    expect(note.message).toContain("Arıza nedeniyle yaklaşık 90 dk");
  });
  it("ESLESTI iken 409; başka taşıyıcı 403; geçersiz süre 400", async () => {
    const { carrier, params } = await createShipment("ESLESTI");
    expect((await call(postDelay, carrier, { params, body })).status).toBe(409);
    expect((await call(postDelay, await createUser("CARRIER"), { params, body })).status).toBe(403);
    expect((await call(postDelay, carrier, { params, body: { ...body, minutes: 14 } })).status).toBe(400);
    expect(await prisma.delayReport.count()).toBe(0);
  });
});
