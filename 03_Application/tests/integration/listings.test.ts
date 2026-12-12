import { beforeEach, describe, expect, it } from "vitest";
import { actingAs, call, createLoad, createOfferRow, createUser, createVehicle, fromNow, HOUR, resetDatabase, statusOf } from "./helpers";
import { GET as searchLoads, POST as postLoad } from "@/app/api/loads/route";
import { GET as getLoad, PATCH as patchLoad } from "@/app/api/loads/[id]/route";
import { POST as publishLoad } from "@/app/api/loads/[id]/publish/route";
import { POST as cancelLoad } from "@/app/api/loads/[id]/cancel/route";
import { POST as register } from "@/app/api/register/route";
import { GET as searchVehicleListings, POST as postVehicleListing } from "@/app/api/vehicle-listings/route";
import { POST as cancelVehicleListing } from "@/app/api/vehicle-listings/[id]/cancel/route";
import { GET as listVehicles, POST as postVehicle } from "@/app/api/vehicles/route";
import { PATCH as patchVehicle } from "@/app/api/vehicles/[id]/route";
import { PATCH as verifyVehicle } from "@/app/api/admin/vehicles/[id]/route";
import { PATCH as patchUser } from "@/app/api/admin/users/[id]/route";
import { prisma } from "@/lib/db";
import { authenticate } from "@/server/services/user-service";

beforeEach(resetDatabase);

const loadBody = (over: Record<string, unknown> = {}) => ({
  originCity: "Isparta", destinationCity: "İstanbul", cargoType: "DONMUS_GIDA", weightTons: 18, loadingAt: fromNow(48 * HOUR).toISOString(),
  requiredBodyType: "FRIGORIFIK", requiresColdChain: true, requiredTempC: -18, ...over,
});
const vehicleBody = (over: Record<string, unknown> = {}) => ({
  plate: "32 ABC 123", bodyType: "FRIGORIFIK", maxTonnage: 24, coolingMinC: -25, coolingMaxC: 5, documentNo: "SRC12345", ...over,
});

describe("TC-I-01 FR-01/NFR-03 kayıt, giriş ve parola saklama", () => {
  const body = { name: "Yeni Kullanıcı", email: "yeni@rotayuk.test", password: "Parola123", role: "SHIPPER" };

  it("kayıt 201 döner, parola bcrypt ile saklanır, yalnız doğru parola giriş yapar", async () => {
    const response = await call(register, null, { body });
    expect(response.status).toBe(201);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: body.email } });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$1\d\$/);
    expect(JSON.stringify(user)).not.toContain(body.password);
    expect(response.raw).not.toContain("passwordHash");
    expect(await authenticate({ email: "YENI@rotayuk.test", password: body.password })).toMatchObject({ id: user.id, role: "SHIPPER" });
    expect(await authenticate({ email: body.email, password: "Parola124" })).toBeNull();
    expect(await authenticate({ email: "bozuk", password: "" })).toBeNull();
  });
  it("mükerrer e-posta 409, yönetici rolü ve zayıf parola 400", async () => {
    await call(register, null, { body });
    expect((await call(register, null, { body })).status).toBe(409);
    const admin = await call(register, null, { body: { ...body, email: "a@rotayuk.test", role: "ADMIN" } });
    expect(admin).toMatchObject({ status: 400, body: { error: { code: "VALIDATION", fields: { role: expect.any(Array) } } } });
    const weak = await call(register, null, { body: { ...body, email: "b@rotayuk.test", password: "parolaparola" } });
    expect(weak.body.error.fields).toHaveProperty("password");
  });
  it("pasifleştirilen kullanıcı giriş yapamaz ve açık oturumu geçersizleşir", async () => {
    await call(register, null, { body });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: body.email } });
    const admin = await createUser("ADMIN");
    expect((await call(patchUser, admin, { params: { id: user.id }, body: { isActive: false } })).status).toBe(200);
    expect(await authenticate({ email: body.email, password: body.password })).toBeNull();
    expect((await call(searchLoads, user)).status).toBe(401);
    expect((await call(patchUser, admin, { params: { id: admin.id }, body: { isActive: false } })).status).toBe(400);
  });
});

describe("TC-I-02 FR-03 yük ilanı oluşturma", () => {
  it("geçerli ilan 201 ve ILAN_ACIK; listede görünür", async () => {
    const shipper = await createUser("SHIPPER");
    const created = await call(postLoad, shipper, { body: loadBody() });
    expect(created).toMatchObject({ status: 201, body: { status: "ILAN_ACIK", weightTons: 18, requiredTempC: -18, listingNo: expect.any(Number) } });
    const list = await call(searchLoads, shipper);
    expect(list.body.items.map((l: { id: string }) => l.id)).toEqual([created.body.id]);
  });
  it.each([[0], [45]])("%s ton 400 ve alan hatası; kayıt oluşmaz", async (weightTons) => {
    const shipper = await createUser("SHIPPER");
    const response = await call(postLoad, shipper, { body: loadBody({ weightTons }) });
    expect(response).toMatchObject({ status: 400, body: { error: { code: "VALIDATION", fields: { weightTons: expect.any(Array) } } } });
    expect(await prisma.loadListing.count()).toBe(0);
  });
  it("taşıyıcı yük ilanı açamaz (403), anonim 401", async () => {
    expect((await call(postLoad, await createUser("CARRIER"), { body: loadBody() })).status).toBe(403);
    expect((await call(postLoad, null, { body: loadBody() })).status).toBe(401);
  });
  it("UC-01 A1: taslak yalnız sahibine görünür, düzenlenir ve yayınlanır", async () => {
    const [shipper, other] = [await createUser("SHIPPER"), await createUser("SHIPPER")];
    const draft = await call(postLoad, shipper, { body: loadBody({ draft: true }) });
    const params = { id: draft.body.id };
    expect(draft.body.status).toBe("TASLAK");
    expect((await call(searchLoads, shipper)).body.total).toBe(0);
    expect((await call(getLoad, other, { params })).status).toBe(404);
    expect((await call(patchLoad, other, { params, body: loadBody() })).status).toBe(404);
    expect((await call(patchLoad, shipper, { params, body: loadBody({ draft: true, weightTons: 20 }) })).body).toMatchObject({ status: "TASLAK", weightTons: 20 });
    expect((await call(publishLoad, shipper, { params })).body.status).toBe("ILAN_ACIK");
    expect((await call(publishLoad, shipper, { params })).status).toBe(409);
    expect((await call(patchLoad, shipper, { params, body: loadBody() })).status).toBe(409);
    expect((await call(getLoad, other, { params })).status).toBe(200);
  });
  it("tarihi geçmiş taslak yayınlanamaz", async () => {
    const shipper = await createUser("SHIPPER");
    const load = await createLoad(shipper.id, { status: "TASLAK", loadingAt: fromNow(-HOUR) });
    expect((await call(publishLoad, shipper, { params: { id: load.id } })).status).toBe(409);
  });
  it("sahibi eşleşmemiş ilanı iptal eder; bekleyen teklifler reddedilir", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" });
    const offer = await createOfferRow(load, await createVehicle(carrier.id));
    expect((await call(cancelLoad, await createUser("SHIPPER"), { params: { id: load.id } })).status).toBe(403);
    expect((await call(cancelLoad, shipper, { params: { id: load.id } })).status).toBe(200);
    expect(await statusOf(load.id)).toBe("IPTAL_EDILDI");
    expect((await prisma.offer.findUniqueOrThrow({ where: { id: offer.id } })).status).toBe("REJECTED");
    expect((await call(cancelLoad, shipper, { params: { id: load.id } })).status).toBe(409);
    expect((await call(cancelLoad, shipper, { params: { id: "yok" } })).status).toBe(404);
  });
});

describe("FR-02/FR-04 araç ve boş araç ilanı (TC-S-03 API karşılığı)", () => {
  it("araç eklenir, güncellenince doğrulama sıfırlanır, yönetici doğrular", async () => {
    const [carrier, other, admin] = [await createUser("CARRIER"), await createUser("CARRIER"), await createUser("ADMIN")];
    const created = await call(postVehicle, carrier, { body: vehicleBody() });
    expect(created).toMatchObject({ status: 201, body: { plate: "32 ABC 123", verificationStatus: "PENDING" } });
    const params = { id: created.body.id };
    expect((await call(postVehicle, other, { body: vehicleBody() })).status).toBe(409);
    expect((await call(verifyVehicle, carrier, { params, body: { status: "VERIFIED" } })).status).toBe(403);
    expect((await call(verifyVehicle, admin, { params, body: { status: "VERIFIED" } })).body.verificationStatus).toBe("VERIFIED");
    expect((await call(verifyVehicle, admin, { params: { id: "yok" }, body: { status: "VERIFIED" } })).status).toBe(404);
    expect((await call(patchVehicle, carrier, { params, body: vehicleBody({ maxTonnage: 26 }) })).body).toMatchObject({ maxTonnage: 26, verificationStatus: "PENDING" });
    expect((await call(patchVehicle, other, { params, body: vehicleBody() })).status).toBe(404);
    expect((await call(listVehicles, carrier)).body).toHaveLength(1);
  });
  it("boş araç ilanı aracın özelliklerini gösterir, plaka ve belgeyi gizler", async () => {
    const [carrier, other] = [await createUser("CARRIER"), await createUser("CARRIER")];
    const vehicle = await createVehicle(carrier.id, { maxTonnage: 24 });
    const body = { vehicleId: vehicle.id, originCity: "Isparta", destinationCity: "İstanbul", availableFrom: fromNow(HOUR).toISOString(), availableTo: fromNow(48 * HOUR).toISOString() };
    const created = await call(postVehicleListing, carrier, { body });
    expect(created).toMatchObject({ status: 201, body: { vehicle: { bodyType: "FRIGORIFIK", maxTonnage: 24, coolingMinC: -25 } } });
    expect(created.raw).not.toContain(vehicle.plate);
    expect(created.raw).not.toContain("documentNo");
    expect((await call(postVehicleListing, other, { body })).status).toBe(404);
    const params = { id: created.body.id };
    expect((await call(cancelVehicleListing, other, { params })).status).toBe(404);
    expect((await call(cancelVehicleListing, carrier, { params })).status).toBe(200);
    expect((await call(cancelVehicleListing, carrier, { params })).status).toBe(409);
    expect((await call(searchVehicleListings, carrier)).body.total).toBe(0);
  });
});

describe("TC-I-14 FR-05 birleşik filtre", () => {
  async function seed() {
    const good = await createUser("SHIPPER", { ratingAvg: 4.5, ratingCount: 2 });
    const poor = await createUser("SHIPPER", { ratingAvg: 3, ratingCount: 2 });
    const unrated = await createUser("SHIPPER");
    const dry = { requiredBodyType: "TENTELI", requiresColdChain: false, requiredTempC: null } as const;
    const loads = {
      match: await createLoad(good.id),
      atFour: await createLoad((await createUser("SHIPPER", { ratingAvg: 4, ratingCount: 1 })).id, { loadingAt: fromNow(60 * HOUR) }),
      poorRating: await createLoad(poor.id),
      unrated: await createLoad(unrated.id),
      wrongBody: await createLoad(good.id, dry),
      wrongTo: await createLoad(good.id, { destinationCity: "Ankara" }),
      wrongFrom: await createLoad(good.id, { originCity: "Burdur" }),
      adr: await createLoad(good.id, { ...dry, requiredBodyType: "ADR", requiresAdr: true, originCity: "İzmir", weightTons: 30 }),
      matched: await createLoad(good.id, { status: "ESLESTI" }),
      past: await createLoad(good.id, { loadingAt: fromNow(-HOUR) }),
    };
    return { viewer: good, loads };
  }
  const ids = (r: { body: { items: { id: string }[] } }) => r.body.items.map((i) => i.id).sort();
  const sorted = (...rows: { id: string }[]) => rows.map((r) => r.id).sort();

  it("Isparta→İstanbul + Frigorifik + min puan 4 yalnız uygun ilanları döndürür", async () => {
    const { viewer, loads } = await seed();
    const response = await call(searchLoads, viewer, { query: { from: "Isparta", to: "İstanbul", bodyType: "FRIGORIFIK", minRating: "4" } });
    expect(response.status).toBe(200);
    expect(ids(response)).toEqual(sorted(loads.match, loads.atFour));
  });
  it("tekli filtreler: şart, tonaj, tarih; kapalı ve geçmiş ilanlar hiç dönmez", async () => {
    const { viewer, loads } = await seed();
    const all = ids(await call(searchLoads, viewer));
    expect(all).toHaveLength(8);
    expect(all).not.toContain(loads.matched.id);
    expect(all).not.toContain(loads.past.id);
    expect(ids(await call(searchLoads, viewer, { query: { adr: "on" } }))).toEqual([loads.adr.id]);
    expect(ids(await call(searchLoads, viewer, { query: { coldChain: "on", to: "Ankara" } }))).toEqual([loads.wrongTo.id]);
    expect(ids(await call(searchLoads, viewer, { query: { minTon: "30", maxTon: "30" } }))).toEqual([loads.adr.id]);
    const day = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(fromNow(ms));
    expect((await call(searchLoads, viewer, { query: { dateFrom: day(0), dateTo: day(0) } })).body.total).toBe(0);
    expect((await call(searchLoads, viewer, { query: { dateFrom: day(48 * HOUR), dateTo: day(60 * HOUR) } })).body.total).toBe(8);
  });
  it("geçersiz filtre 400; eşleşme yoksa boş liste 200", async () => {
    const { viewer } = await seed();
    expect((await call(searchLoads, viewer, { query: { minTon: "20", maxTon: "10" } })).status).toBe(400);
    expect((await call(searchLoads, viewer, { query: { from: "Van" } })).body).toMatchObject({ items: [], total: 0 });
    expect((await call(searchLoads, viewer, { query: { from: "Isparta' OR '1'='1" } })).status).toBe(400);
  });
  it("boş araç ilanlarında kasa, tonaj, puan ve tarih kesişimi", async () => {
    const carrier = await createUser("CARRIER", { ratingAvg: 4.2, ratingCount: 3 });
    const low = await createUser("CARRIER", { ratingAvg: 2, ratingCount: 3 });
    const listing = async (c: { id: string }, over: Parameters<typeof createVehicle>[1] = {}, fromH = 24, toH = 72) => {
      const v = await createVehicle(c.id, over);
      return prisma.vehicleListing.create({
        data: { carrierId: c.id, vehicleId: v.id, originCity: "Isparta", destinationCity: "İstanbul", availableFrom: fromNow(fromH * HOUR), availableTo: fromNow(toH * HOUR) },
      });
    };
    const match = await listing(carrier);
    const tented = await listing(carrier, { bodyType: "TENTELI", maxTonnage: 10, coolingMinC: null, coolingMaxC: null });
    await listing(low);
    await listing(carrier, {}, -72, -24);
    const query = { from: "Isparta", to: "İstanbul", bodyType: "FRIGORIFIK", minRating: "4" };
    expect(ids(await call(searchVehicleListings, carrier, { query }))).toEqual([match.id]);
    expect(ids(await call(searchVehicleListings, carrier, { query: { coldChain: "on", minRating: "4" } }))).toEqual([match.id]);
    expect(ids(await call(searchVehicleListings, carrier, { query: { maxTon: "10" } }))).toEqual([tented.id]);
    expect((await call(searchVehicleListings, carrier, { query: { bodyType: "TENTELI", adr: "on" } })).body.total).toBe(0);
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(fromNow(48 * HOUR));
    expect((await call(searchVehicleListings, carrier, { query: { dateFrom: day, dateTo: day, minRating: "4" } })).body.total).toBe(2);
  });
  it("sayfalama 20 kayıtla sınırlıdır", async () => {
    const shipper = await createUser("SHIPPER");
    for (let i = 0; i < 21; i++) await createLoad(shipper.id);
    expect((await call(searchLoads, shipper)).body).toMatchObject({ total: 21, pageCount: 2, page: 1 });
    expect((await call(searchLoads, shipper, { query: { page: "2" } })).body.items).toHaveLength(1);
    actingAs(null);
  });
});
