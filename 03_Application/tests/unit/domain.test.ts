import { describe, expect, it } from "vitest";
import { canCancel, minutesUntil, type CancelActor } from "@/lib/domain/cancellation";
import { checkCompatibility, type LoadRequirements, type VehicleCapability } from "@/lib/domain/compatibility";
import { DELIVERY_CODE_PATTERN, generateDeliveryCode, renewCode, verifyDeliveryCode } from "@/lib/domain/delivery-code";
import { DomainError } from "@/lib/domain/errors";
import { locationAccess } from "@/lib/domain/location-access";
import { canReview, nextAverage } from "@/lib/domain/review";
import { SHIPMENT_EVENTS, shouldComplete, transition, type ShipmentEvent } from "@/lib/domain/shipment-state";
import { SHIPMENT_STATUSES, type ShipmentStatus } from "@/lib/domain/types";
import { ACTIVE_SHIPMENT_STATUSES, checkVehicleEligibility } from "@/lib/domain/vehicle-eligibility";

const load = (over: Partial<LoadRequirements> = {}): LoadRequirements => ({
  weightTons: 15, requiredBodyType: null, requiresColdChain: false, requiredTempC: null, requiresAdr: false, ...over,
});
const vehicle = (over: Partial<VehicleCapability> = {}): VehicleCapability => ({
  bodyType: "TENTELI", maxTonnage: 22, coolingMinC: null, coolingMaxC: null, ...over,
});
const frigo = { bodyType: "FRIGORIFIK", coolingMinC: -20, coolingMaxC: 5 } as const;
const cold = { requiresColdChain: true, requiredTempC: -18, requiredBodyType: "FRIGORIFIK" } as const;
const codes = (l: LoadRequirements, v: VehicleCapability) => checkCompatibility(l, v).map((i) => i.code);

describe("TC-U-08 BR-02 uyumluluk karar tablosu (DT-1)", () => {
  it.each([
    ["K1 şartsız, kapasite yeterli", load(), vehicle(), []],
    ["K2 tonaj aşımı", load({ weightTons: 23 }), vehicle(), ["TONNAGE_EXCEEDED"]],
    ["K3 soğuk zincir, soğutucusuz kasa", load(cold), vehicle(), ["COLD_CHAIN_REQUIRED"]],
    ["K4 soğuk zincir, sıcaklık uygun", load(cold), vehicle(frigo), []],
    ["K5 soğuk zincir, sıcaklık aralık dışı", load({ ...cold, requiredTempC: -21 }), vehicle(frigo), ["TEMPERATURE_OUT_OF_RANGE"]],
    ["K6 ADR, ADR kasa", load({ requiresAdr: true, requiredBodyType: "ADR" }), vehicle({ bodyType: "ADR" }), []],
    ["K7 ADR, ADR olmayan kasa", load({ requiresAdr: true, requiredBodyType: "ADR" }), vehicle(), ["ADR_REQUIRED"]],
    ["K8 farklı zorunlu kasa", load({ requiredBodyType: "DAMPERLI" }), vehicle(), ["BODY_TYPE_MISMATCH"]],
    ["K9 tonaj + soğuk zincir", load({ ...cold, weightTons: 25 }), vehicle(), ["TONNAGE_EXCEEDED", "COLD_CHAIN_REQUIRED"]],
  ] as const)("%s", (_, l, v, expected) => {
    expect(codes(l, v)).toEqual(expected);
  });
  it("sıcaklık sınırları dâhildir ve her ihlal Türkçe mesaj taşır", () => {
    expect(codes(load({ ...cold, requiredTempC: -20 }), vehicle(frigo))).toEqual([]);
    expect(codes(load({ ...cold, requiredTempC: 5 }), vehicle(frigo))).toEqual([]);
    expect(codes(load({ ...cold, requiredTempC: 6 }), vehicle(frigo))).toEqual(["TEMPERATURE_OUT_OF_RANGE"]);
    expect(checkCompatibility(load({ weightTons: 23 }), vehicle())[0].message).toBe("Yük ağırlığı (23 ton) aracın azami tonajını (22 ton) aşıyor.");
  });
});

describe("TC-U-25 CR-02 araç kullanılabilirliği karar tablosu (DT-5)", () => {
  const ok = "izin";
  it.each([
    ["K1", "OFFER", "VERIFIED", false, ok],
    ["K2", "OFFER", "VERIFIED", true, ok],
    ["K3", "OFFER", "PENDING", false, "VEHICLE_NOT_VERIFIED"],
    ["K4", "OFFER", "REJECTED", false, "VEHICLE_NOT_VERIFIED"],
    ["K5", "ACCEPT", "VERIFIED", false, ok],
    ["K6", "ACCEPT", "VERIFIED", true, "VEHICLE_IN_USE"],
    ["K7", "ACCEPT", "PENDING", false, "VEHICLE_NOT_VERIFIED"],
    ["K8", "ACCEPT", "REJECTED", true, "VEHICLE_NOT_VERIFIED"],
  ] as const)("%s %s, belge %s, aktif sevkiyat %s → %s", (_, stage, verification, hasActiveShipment, expected) => {
    const decision = checkVehicleEligibility({ stage, verification, hasActiveShipment });
    expect(decision.allowed ? ok : decision.code).toBe(expected);
    if (!decision.allowed) expect(decision.reason).toMatch(expected === "VEHICLE_IN_USE" ? /başka bir sevkiyatta/ : /doğrulanmadığı/);
  });
  it("aracı yalnız ESLESTI ve YOLDA meşgul eder", () => {
    expect(SHIPMENT_STATUSES.filter((s) => (ACTIVE_SHIPMENT_STATUSES as readonly string[]).includes(s))).toEqual(["ESLESTI", "YOLDA"]);
  });
});

describe("TC-U-09 BR-02 kapasite sınırı (BVA)", () => {
  it.each([[21.9, []], [22.0, []], [22.1, ["TONNAGE_EXCEEDED"]]])("22 t araç, %s t yük → %o", (weightTons, expected) => {
    expect(codes(load({ weightTons }), vehicle({ maxTonnage: 22 }))).toEqual(expected);
  });
});

/** STP ST-1 (tam tablo). Uygulamadaki tablodan bağımsız olarak elle yazılmıştır. */
const VALID: [ShipmentStatus, ShipmentEvent, ShipmentStatus][] = [
  ["TASLAK", "PUBLISH", "ILAN_ACIK"],
  ["ILAN_ACIK", "OFFER_RECEIVED", "TEKLIF_BEKLIYOR"],
  ["ILAN_ACIK", "CANCEL", "IPTAL_EDILDI"],
  ["TEKLIF_BEKLIYOR", "OFFER_RECEIVED", "TEKLIF_BEKLIYOR"],
  ["TEKLIF_BEKLIYOR", "OFFERS_CLEARED", "ILAN_ACIK"],
  ["TEKLIF_BEKLIYOR", "OFFER_ACCEPTED", "ESLESTI"],
  ["TEKLIF_BEKLIYOR", "CANCEL", "IPTAL_EDILDI"],
  ["ESLESTI", "DEPART", "YOLDA"],
  ["ESLESTI", "CANCEL", "IPTAL_EDILDI"],
  ["YOLDA", "CODE_REJECTED", "YOLDA"],
  ["YOLDA", "CODE_ACCEPTED", "TESLIM_EDILDI"],
  ["YOLDA", "CANCEL", "IPTAL_EDILDI"],
  ["TESLIM_EDILDI", "COMPLETE", "TAMAMLANDI"],
];

describe("TC-U-13 BR-03 geçerli durum geçişleri (ST-1)", () => {
  it.each(VALID)("%s --%s--> %s", (from, event, to) => {
    expect(transition(from, event)).toBe(to);
  });
  it.each([
    ["tek puan, 6 gün 23 sa 59 dk", 1, 7 * 1440 - 1, false],
    ["tek puan, tam 7 gün", 1, 7 * 1440, true],
    ["puan yok, 7 gün", 0, 7 * 1440, true],
    ["iki puan, hemen", 2, 0, true],
  ])("A-01 tamamlanma koşulu: %s", (_, reviews, minutes, expected) => {
    const deliveredAt = new Date("2026-12-12T10:00:00Z");
    expect(shouldComplete(reviews, deliveredAt, new Date(deliveredAt.getTime() + minutes * 60_000))).toBe(expected);
  });
});

describe("TC-U-14 BR-03 geçersiz durum geçişleri", () => {
  const valid = new Set(VALID.map(([s, e]) => `${s}/${e}`));
  const invalid = SHIPMENT_STATUSES.flatMap((s) => SHIPMENT_EVENTS.map((e) => [s, e] as const)).filter(([s, e]) => !valid.has(`${s}/${e}`));

  it("tablo dışı çift sayısı beklenen kadardır (8 × 9 − 13)", () => {
    expect(invalid).toHaveLength(59);
  });
  it.each(invalid)("%s --%s--> INVALID_TRANSITION", (from, event) => {
    expect(() => transition(from, event)).toThrow(expect.objectContaining({ code: "INVALID_TRANSITION" }));
    expect(() => transition(from, event)).toThrow(DomainError);
  });
});

describe("TC-U-15 FR-10 teslim kodu", () => {
  const state = (over = {}) => ({ code: "012345", failedAttempts: 0, used: false, ...over });

  it("üretilen kodlar 6 rakamdır ve sabit değildir", () => {
    const generated = Array.from({ length: 1000 }, generateDeliveryCode);
    expect(generated.every((c) => DELIVERY_CODE_PATTERN.test(c))).toBe(true);
    expect(new Set(generated).size).toBeGreaterThan(900);
  });
  it("doğru kod kabul edilir", () => {
    expect(verifyDeliveryCode(state(), "012345")).toEqual({ result: "ACCEPTED" });
  });
  it.each(["012346", "01234", "0123456", "01234a", ""])("hatalı kod reddedilir: %s", (input) => {
    expect(verifyDeliveryCode(state(), input)).toEqual({ result: "REJECTED", failedAttempts: 1, remainingAttempts: 4, nowLocked: false });
  });
  it("kullanılmış kod tekrar kabul edilmez", () => {
    expect(verifyDeliveryCode(state({ used: true }), "012345")).toEqual({ result: "USED" });
  });
  it("4. yanlışta açık, 5. yanlışta kilitli; kilitliyken doğru kod da reddedilir", () => {
    expect(verifyDeliveryCode(state({ failedAttempts: 3 }), "999999")).toMatchObject({ remainingAttempts: 1, nowLocked: false });
    expect(verifyDeliveryCode(state({ failedAttempts: 4 }), "999999")).toMatchObject({ remainingAttempts: 0, nowLocked: true });
    expect(verifyDeliveryCode(state({ failedAttempts: 4 }), "012345")).toEqual({ result: "ACCEPTED" });
    expect(verifyDeliveryCode(state({ failedAttempts: 5 }), "012345")).toEqual({ result: "LOCKED" });
  });
});

describe("TC-U-24 CR-01 teslim kodu yenileme kuralı", () => {
  it.each([
    [0, 0, false], [4, 0, false], [5, 0, true], [5, 2, true], [5, 3, false], [4, 3, false],
  ])("%i hatalı deneme, %i yenileme → izin %s", (failedAttempts, renewals, allowed) => {
    expect(renewCode({ code: "123456", failedAttempts, renewals }).allowed).toBe(allowed);
  });
  it("yeni kod 6 hanelidir ve eskisinden farklıdır", () => {
    for (let i = 0; i < 1000; i++) {
      const renewal = renewCode({ code: "123456", failedAttempts: 5, renewals: 0 });
      if (!renewal.allowed) throw new Error("Yenileme beklenirdi");
      expect(renewal.code).toMatch(DELIVERY_CODE_PATTERN);
      expect(renewal.code).not.toBe("123456");
    }
  });
});

describe("TC-U-16 BR-04 iptal karar tablosu (DT-2)", () => {
  it.each<[string, ShipmentStatus, number, CancelActor, boolean]>([
    ["R1 ilan açık, sahibi", "ILAN_ACIK", 30, "PARTY", true],
    ["R1 teklif bekliyor, sahibi", "TEKLIF_BEKLIYOR", 30, "PARTY", true],
    ["R1 ilan açık, yönetici", "ILAN_ACIK", 30, "ADMIN", false],
    ["R2 eşleşti, 121 dk, taraf", "ESLESTI", 121, "PARTY", true],
    ["R2 eşleşti, 120 dk, taraf", "ESLESTI", 120, "PARTY", true],
    ["R3 eşleşti, 119 dk, taraf", "ESLESTI", 119, "PARTY", false],
    ["R4 eşleşti, 119 dk, yönetici", "ESLESTI", 119, "ADMIN", true],
    ["R5 yolda, taraf", "YOLDA", 600, "PARTY", false],
    ["R6 yolda, yönetici", "YOLDA", -60, "ADMIN", true],
    ["R7 teslim edildi, yönetici", "TESLIM_EDILDI", 0, "ADMIN", false],
    ["R7 tamamlandı, taraf", "TAMAMLANDI", 0, "PARTY", false],
    ["R7 iptal edildi, yönetici", "IPTAL_EDILDI", 0, "ADMIN", false],
    ["taslak", "TASLAK", 600, "PARTY", false],
  ])("%s", (_, status, minutes, actor, allowed) => {
    expect(canCancel(status, minutes, actor).allowed).toBe(allowed);
  });
  it("kalan süre dakika cinsinden hesaplanır", () => {
    expect(minutesUntil(new Date("2026-12-12T12:00:00Z"), new Date("2026-12-12T10:00:00Z"))).toBe(120);
  });
    it("ms hassasiyeti: yüklemeye 119 dakika 59 saniye 999 ms kaldığında taraf iptal edemez", () => {
    const loadingAt = new Date("2026-12-12T12:00:00.000Z");
    const now = new Date("2026-12-12T10:00:00.001Z");

    expect(canCancel("ESLESTI", minutesUntil(loadingAt, now), "PARTY").allowed).toBe(false);
  });
});

describe("TC-U-18 BR-05 puanlama karar tablosu (DT-4)", () => {
  const cases = SHIPMENT_STATUSES.flatMap((status) =>
    [true, false].flatMap((isParty) => [true, false].map((alreadyReviewed) => ({ status, isParty, alreadyReviewed }))),
  );
  it.each(cases)("$status taraf=$isParty puanladı=$alreadyReviewed", ({ status, isParty, alreadyReviewed }) => {
    const decision = canReview({ status, isParty, alreadyReviewed });
    const delivered = status === "TESLIM_EDILDI" || status === "TAMAMLANDI";
    if (isParty && delivered && !alreadyReviewed) return expect(decision).toEqual({ allowed: true });
    const code = !isParty ? "REVIEW_FORBIDDEN" : !delivered ? "REVIEW_TOO_EARLY" : "REVIEW_DUPLICATE";
    expect(decision).toMatchObject({ allowed: false, code });
  });
  it("ortalama yeni puanla güncellenir", () => {
    expect(nextAverage(0, 0, 5)).toEqual({ average: 5, count: 1 });
    expect(nextAverage(5, 1, 4)).toEqual({ average: 4.5, count: 2 });
  });
});

describe("TC-U-21 BR-06 konum erişimi karar tablosu (DT-3)", () => {
  const requesters = { "ilgili yük sahibi": "shipper-1", "başka yük sahibi": "shipper-2", "ilgili taşıyıcı": "carrier-1", "başka taşıyıcı": "carrier-2", yönetici: "admin" };
  for (const status of SHIPMENT_STATUSES) {
    it.each(Object.entries(requesters))(`${status} / %s`, (_, id) => {
      const allowed = status === "YOLDA" && id === "shipper-1";
      expect(locationAccess(status, "shipper-1", { id })).toBe(allowed ? "ALLOW" : "FORBIDDEN");
    });
    it(`${status} / anonim`, () => {
      expect(locationAccess(status, "shipper-1", null)).toBe("UNAUTHENTICATED");
    });
  }
});
