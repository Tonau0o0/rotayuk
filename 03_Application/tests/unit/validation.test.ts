import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import {
  breakIntervalSchema,
  delaySchema,
  listingFilterSchema,
  loadSchema,
  locationSchema,
  passwordSchema,
  plateSchema,
  registerSchema,
  reviewSchema,
  routeSchema,
  vehicleListingSchema,
  vehicleSchema,
} from "@/lib/validation/schemas";

const MINUTE = 60_000;
const inMinutes = (n: number) => new Date(Date.now() + n * MINUTE).toISOString();

const vehicle = (over: Record<string, unknown> = {}) => ({
  plate: "32 ABC 123", bodyType: "FRIGORIFIK", maxTonnage: 24, coolingMinC: -25, coolingMaxC: 5, documentNo: "SRC12345", ...over,
});
const load = (over: Record<string, unknown> = {}) => ({
  originCity: "Isparta", destinationCity: "İstanbul", cargoType: "GIDA", weightTons: 18, loadingAt: inMinutes(60), ...over,
});

function errorFields(schema: ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : [...new Set(result.error.issues.map((i) => i.path.join(".")))];
}
const accepts = (schema: ZodType, value: unknown) => schema.safeParse(value).success;

describe("TC-U-01 FR-01 parola asgari uzunluk (BVA)", () => {
  it.each([["abcde12", false], ["abcdef12", true], ["abcdefg12", true]])("%s → %s", (value, ok) => {
    expect(accepts(passwordSchema, value)).toBe(ok);
  });
});

describe("TC-U-02 FR-01 parola içerik sınıfları (EP)", () => {
  it.each([["Parola123", true], ["şifreğ12", true], ["parolaparola", false], ["1234567890", false], ["", false]])("%s → %s", (value, ok) => {
    expect(accepts(passwordSchema, value)).toBe(ok);
  });
  it("kayıt şeması yönetici rolünü reddeder (A-07)", () => {
    const base = { name: "Deneme", email: "deneme@rotayuk.test", password: "Parola123" };
    expect(errorFields(registerSchema, { ...base, role: "ADMIN" })).toEqual(["role"]);
    expect(accepts(registerSchema, { ...base, role: "SHIPPER" })).toBe(true);
  });
});

describe("TC-U-03 FR-02 araç azami tonajı (BVA)", () => {
  it.each([[0, false], [0.9, false], [1, true], [2, true], [39, true], [40, true], [40.1, false], [41, false], ["", false], [22.55, false]])(
    "%s ton → %s",
    (maxTonnage, ok) => {
      expect(errorFields(vehicleSchema, vehicle({ maxTonnage }))).toEqual(ok ? [] : ["maxTonnage"]);
    },
  );
});

describe("TC-U-04 FR-02 soğutma aralığı (BVA)", () => {
  it.each([[-26, false], [-25, true], [-24, true]])("min %s °C → %s", (coolingMinC, ok) => {
    expect(accepts(vehicleSchema, vehicle({ coolingMinC }))).toBe(ok);
  });
  it.each([[14, true], [15, true], [16, false]])("max %s °C → %s", (coolingMaxC, ok) => {
    expect(accepts(vehicleSchema, vehicle({ coolingMaxC }))).toBe(ok);
  });
  it("min > max reddedilir, min = max kabul edilir", () => {
    expect(errorFields(vehicleSchema, vehicle({ coolingMinC: 5, coolingMaxC: 4 }))).toEqual(["coolingMinC"]);
    expect(accepts(vehicleSchema, vehicle({ coolingMinC: 4, coolingMaxC: 4 }))).toBe(true);
  });
  it("Frigorifik araçta aralık zorunludur", () => {
    expect(errorFields(vehicleSchema, vehicle({ coolingMinC: "", coolingMaxC: "" }))).toEqual(["coolingMinC", "coolingMaxC"]);
  });
  it("Frigorifik olmayan araçta aralık kaydedilmez", () => {
    expect(vehicleSchema.parse(vehicle({ bodyType: "TENTELI" }))).toMatchObject({ coolingMinC: null, coolingMaxC: null });
  });
});

describe("TC-U-05 FR-02 plaka (EP)", () => {
  it.each([["32 ABC 123", "32 ABC 123"], ["34AB1234", "34 AB 1234"], ["01A12345", "01 A 12345"], ["81 ZZ 99", "81 ZZ 99"], ["  06 abc 12 ", "06 ABC 12"]])(
    "geçerli: %s",
    (value, normalized) => {
      expect(plateSchema.parse(value)).toBe(normalized);
    },
  );
  it.each(["00 AB 123", "82 AB 123", "ABC 34 12", "34 ABCD 12", "34 AB 1", "34 AB 123456", ""])("geçersiz: %s", (value) => {
    expect(accepts(plateSchema, value)).toBe(false);
  });
});

describe("TC-U-06 FR-03 yük ağırlığı (BVA)", () => {
  it.each([[-5, false], [0, false], [0.9, false], [1, true], [2, true], [39, true], [40, true], [41, false], [45, false]])("%s ton → %s", (weightTons, ok) => {
    expect(errorFields(loadSchema, load({ weightTons }))).toEqual(ok ? [] : ["weightTons"]);
  });
  it("soğuk zincir şartı Frigorifik kasa anlamına gelir", () => {
    expect(loadSchema.parse(load({ requiresColdChain: true, requiredTempC: -18 }))).toMatchObject({ requiredBodyType: "FRIGORIFIK", requiredTempC: -18 });
    expect(loadSchema.parse(load({ requiresAdr: true }))).toMatchObject({ requiredBodyType: "ADR" });
  });
  it.each([
    [{ requiresColdChain: true, requiredTempC: -18, requiresAdr: true }, "requiresAdr"],
    [{ requiresColdChain: true }, "requiredTempC"],
    [{ requiresColdChain: true, requiredTempC: -18, requiredBodyType: "TENTELI" }, "requiredBodyType"],
    [{ requiresAdr: true, requiredBodyType: "ACIK" }, "requiredBodyType"],
    [{ destinationCity: "Isparta" }, "destinationCity"],
  ])("çelişkili şartlar reddedilir: %o", (over, field) => {
    expect(errorFields(loadSchema, load(over))).toEqual([field]);
  });
});

describe("TC-U-07 FR-03 yükleme tarihi sınıfları (EP)", () => {
  it.each([["geçmiş", -1, false], ["şimdi", 0, false], ["gelecek", 1, true]])("%s → %s", (_, offset, ok) => {
    expect(errorFields(loadSchema, load({ loadingAt: inMinutes(offset) }))).toEqual(ok ? [] : ["loadingAt"]);
  });
  it.each(["tarih değil", "", null])("geçersiz metin: %s", (loadingAt) => {
    expect(errorFields(loadSchema, load({ loadingAt }))).toEqual(["loadingAt"]);
  });
  it("boş araç ilanında bitiş başlangıçtan önce olamaz (FR-04)", () => {
    const base = { vehicleId: "v1", originCity: "Isparta", destinationCity: "İstanbul", availableFrom: inMinutes(120) };
    expect(errorFields(vehicleListingSchema, { ...base, availableTo: inMinutes(60) })).toEqual(["availableTo"]);
    expect(accepts(vehicleListingSchema, { ...base, availableTo: inMinutes(180) })).toBe(true);
    expect(errorFields(vehicleListingSchema, { ...base, destinationCity: "Isparta", availableTo: inMinutes(180) })).toEqual(["destinationCity"]);
  });
});

describe("TC-U-10 BR-01 mola aralığı (BVA)", () => {
  it.each([[0.5, false], [0.9, false], [1.0, true], [1.1, true], [4.4, true], [4.5, true], [4.6, false], [5.0, false]])("%s saat → %s", (value, ok) => {
    const result = breakIntervalSchema.safeParse(value);
    expect(result.success).toBe(ok);
    if (!result.success) expect(result.error.issues[0].message).toContain("geçerli aralık 1,0–4,5 saat");
  });
  it("0,1 saatten ince hassasiyet reddedilir", () => {
    expect(accepts(breakIntervalSchema, 2.25)).toBe(false);
  });
  it("rota isteği: aynı başlangıç ve varış reddedilir, koordinat kabul edilir", () => {
    expect(errorFields(routeSchema, { origin: "Isparta", destination: "Isparta", breakIntervalH: 4 })).toEqual(["destination"]);
    expect(accepts(routeSchema, { origin: { lat: 37.7, lng: 30.5 }, destination: "Ankara", breakIntervalH: 4 })).toBe(true);
  });
});

describe("TC-U-17 BR-05 puan ve yorum (BVA)", () => {
  it.each([[0, false], [1, true], [5, true], [6, false], [3.5, false]])("puan %s → %s", (rating, ok) => {
    expect(errorFields(reviewSchema, { rating })).toEqual(ok ? [] : ["rating"]);
  });
  it.each([[0, true], [500, true], [501, false]])("yorum %s karakter → %s", (length, ok) => {
    expect(errorFields(reviewSchema, { rating: 5, comment: "a".repeat(length) })).toEqual(ok ? [] : ["comment"]);
  });
});

describe("TC-U-19 FR-12 gecikme süresi ve nedeni (BVA + EP)", () => {
  it.each([[14, false], [15, true], [16, true], [1439, true], [1440, true], [1441, false]])("%s dk → %s", (minutes, ok) => {
    expect(errorFields(delaySchema, { reason: "ARIZA", minutes })).toEqual(ok ? [] : ["minutes"]);
  });
  it.each([["ARIZA", true], ["KAZA", true], ["HAVA_MUHALEFETI", true], ["TRAFIK", false]])("neden %s → %s", (reason, ok) => {
    expect(errorFields(delaySchema, { reason, minutes: 60 })).toEqual(ok ? [] : ["reason"]);
  });
});

describe("TC-U-22 FR-05 filtre doğrulama", () => {
  it("boş filtre ve boş metinler geçerlidir", () => {
    expect(listingFilterSchema.parse({})).toMatchObject({ page: 1, coldChain: false, adr: false });
    expect(listingFilterSchema.parse({ from: "", minTon: "", minRating: "", dateFrom: "" })).toMatchObject({ from: undefined, minTon: undefined });
  });
  it.each([
    [{ minTon: "10", maxTon: "20" }, []],
    [{ minTon: "20", maxTon: "20" }, []],
    [{ minTon: "20", maxTon: "10" }, ["minTon"]],
    [{ minTon: "0" }, ["minTon"]],
    [{ maxTon: "41" }, ["maxTon"]],
    [{ minRating: "0" }, ["minRating"]],
    [{ minRating: "1" }, []],
    [{ minRating: "5" }, []],
    [{ minRating: "6" }, ["minRating"]],
    [{ dateFrom: "2027-01-02", dateTo: "2027-01-01" }, ["dateFrom"]],
    [{ dateFrom: "2027-01-01", dateTo: "2027-01-01" }, []],
    [{ dateFrom: "01.01.2027" }, ["dateFrom"]],
    [{ from: "Atlantis" }, ["from"]],
    [{ bodyType: "UCAK" }, ["bodyType"]],
  ])("%o → hata alanları %o", (filter, fields) => {
    expect(errorFields(listingFilterSchema, filter)).toEqual(fields);
  });
});

describe("TC-U-23 FR-09 koordinat sınırları (BVA)", () => {
  it.each([[-90.0001, false], [-90, true], [90, true], [90.0001, false], [Number.NaN, false]])("enlem %s → %s", (lat, ok) => {
    expect(errorFields(locationSchema, { lat, lng: 30 })).toEqual(ok ? [] : ["lat"]);
  });
  it.each([[-180.0001, false], [-180, true], [180, true], [180.0001, false]])("boylam %s → %s", (lng, ok) => {
    expect(errorFields(locationSchema, { lat: 38, lng })).toEqual(ok ? [] : ["lng"]);
  });
});
