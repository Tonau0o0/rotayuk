import { beforeEach, describe, expect, it } from "vitest";
import { call, createLoad, createOfferRow, createShipment, createUser, createVehicle, fromNow, HOUR, resetDatabase, statusOf } from "./helpers";
import { GET as listOffers, POST as postOffer } from "@/app/api/offers/route";
import { POST as offerAction } from "@/app/api/offers/[id]/[action]/route";
import { GET as getShipment } from "@/app/api/shipments/[id]/route";
import { GET as listNotifications } from "@/app/api/notifications/route";
import { POST as readNotifications } from "@/app/api/notifications/read/route";
import { POST as cancelVehicleListing } from "@/app/api/vehicle-listings/[id]/cancel/route";
import { POST as cancelShipment } from "@/app/api/shipments/[id]/cancel/route";
import { PATCH as patchVehicle } from "@/app/api/vehicles/[id]/route";
import { prisma } from "@/lib/db";
import { vehicleSchema } from "@/lib/validation/schemas";
import { acceptOffer } from "@/server/services/offer-service";
import { updateVehicle } from "@/server/services/vehicle-service";
import { lockVehicle } from "@/server/services/db-types";

beforeEach(resetDatabase);

const act = (user: { id: string }, id: string, action: string) => call(offerAction, user, { params: { id, action }, body: {} });
const offerStatus = async (id: string) => (await prisma.offer.findUniqueOrThrow({ where: { id } })).status;

async function vehicleListing(carrierId: string) {
  const vehicle = await createVehicle(carrierId);
  return prisma.vehicleListing.create({
    data: { carrierId, vehicleId: vehicle.id, originCity: "Isparta", destinationCity: "İstanbul", availableFrom: fromNow(HOUR), availableTo: fromNow(72 * HOUR) },
  });
}

describe("TC-I-03 FR-06/BR-02 uyumsuz teklif sunucuda engellenir", () => {
  it.each([
    ["18 t frigorifik araç", { maxTonnage: 18 }, ["TONNAGE_EXCEEDED"]],
    ["24 t tenteli araç", { maxTonnage: 24, bodyType: "TENTELI", coolingMinC: null, coolingMaxC: null }, ["COLD_CHAIN_REQUIRED"]],
    ["sıcaklığı yetersiz frigorifik", { maxTonnage: 24, coolingMinC: 0, coolingMaxC: 5 }, ["TEMPERATURE_OUT_OF_RANGE"]],
  ] as const)("%s → 422, kayıt yok", async (_, vehicleOver, codes) => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id, { weightTons: 20 });
    const vehicle = await createVehicle(carrier.id, vehicleOver);
    const response = await call(postOffer, carrier, { body: { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id } });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("INCOMPATIBLE");
    expect(response.body.error.details.reasons.map((r: { code: string }) => r.code)).toEqual(codes);
    expect(response.body.error.message.length).toBeGreaterThan(10);
    expect(await prisma.offer.count()).toBe(0);
    expect(await statusOf(load.id)).toBe("ILAN_ACIK");
  });
  it("denetim kabul anında da çalışır (araç sonradan değişmişse)", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" });
    const vehicle = await createVehicle(carrier.id);
    const offer = await createOfferRow(load, vehicle);
    await prisma.vehicle.update({ where: { id: vehicle.id }, data: { maxTonnage: 10 } });
    expect((await act(shipper, offer.id, "accept")).status).toBe(422);
    expect(await statusOf(load.id)).toBe("TEKLIF_BEKLIYOR");
    expect(await prisma.shipment.count()).toBe(0);
  });
});

describe("TC-I-15 BR-02 aktif sevkiyattaki araç uyumsuz hale getirilemez", () => {
  const body = { plate: "32 DEG 101", bodyType: "TENTELI", maxTonnage: 5, documentNo: "SRC12345" };
  it("BUG-02: eşleşmiş sevkiyatta uyumsuz araç değişikliği 409", async () => {
    const { carrier, vehicle } = await createShipment("ESLESTI");
    const response = await call(patchVehicle, carrier, { params: { id: vehicle.id }, body });
    expect(response.status).toBe(409);
    expect((await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicle.id } })).bodyType).toBe("FRIGORIFIK");
  });
  it("aktif sevkiyatta yükle uyumlu değişiklik serbesttir", async () => {
    const { carrier, vehicle } = await createShipment("YOLDA");
    const compatible = { plate: "32 DEG 102", bodyType: "FRIGORIFIK", maxTonnage: 20, documentNo: "SRC12345", coolingMinC: -20, coolingMaxC: 0 };
    expect((await call(patchVehicle, carrier, { params: { id: vehicle.id }, body: compatible })).status).toBe(200);
  });
  it("kabul yanıtı, kilit altında denetlenen güncel aracı döner", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const [load, vehicle] = [await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" }), await createVehicle(carrier.id)];
    const offer = await createOfferRow(load, vehicle);
    let pending!: ReturnType<typeof acceptOffer>;
    await prisma.$transaction(async (tx) => {
      await lockVehicle(tx, vehicle.id);
      pending = acceptOffer({ id: shipper.id, role: "SHIPPER" } as Parameters<typeof acceptOffer>[0], offer.id);
      await new Promise((resolve) => setTimeout(resolve, 1000)); // kabul, araç kilidinde bekler
      await tx.vehicle.update({ where: { id: vehicle.id }, data: { maxTonnage: 23 } });
    }, { timeout: 10_000 });
    expect((await pending).vehicle.maxTonnage).toBe(23);
  });
  it("kabul ile araç değişikliği yarışında uyumsuz eşleşme oluşmaz (10 tekrar)", async () => {
    for (let i = 0; i < 10; i++) {
      const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
      const [load, vehicle] = [await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" }), await createVehicle(carrier.id)];
      const offer = await createOfferRow(load, vehicle);
      const change = { ...body, plate: `32 DEG 2${i}0` };
      // Oturum taklidi ortak olduğundan istekler servis düzeyinde yarıştırılır.
      const [accepted, updated] = await Promise.allSettled([acceptOffer(shipper, offer.id), updateVehicle(carrier.id, vehicle.id, vehicleSchema.parse(change))]);
      expect([accepted.status, updated.status].sort()).toEqual(["fulfilled", "rejected"]);
    }
  });
  it("sevkiyat bittikten sonra araç serbestçe değiştirilebilir", async () => {
    const { carrier, vehicle } = await createShipment("TESLIM_EDILDI");
    expect((await call(patchVehicle, carrier, { params: { id: vehicle.id }, body })).status).toBe(200);
  });
});

describe("TC-I-17 CR-02 doğrulanmamış veya meşgul araç eşleşemez", () => {
  const offerBody = (loadId: string, vehicleId: string) => ({ body: { direction: "CARRIER_OFFER", loadId, vehicleId } });
  it.each(["PENDING", "REJECTED"] as const)("A-08: belgesi %s araçla teklif 422, kayıt yok", async (verificationStatus) => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id);
    const vehicle = await createVehicle(carrier.id, { verificationStatus });
    const response = await call(postOffer, carrier, offerBody(load.id, vehicle.id));
    expect(response).toMatchObject({ status: 422, body: { error: { code: "VEHICLE_NOT_VERIFIED", message: expect.stringContaining("doğrulanmadığı") } } });
    expect(await prisma.offer.count()).toBe(0);
    expect(await statusOf(load.id)).toBe("ILAN_ACIK");
  });
  it("A-08: doğrulanmamış aracın boş araç ilanına talep 422", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const [load, listing] = [await createLoad(shipper.id), await vehicleListing(carrier.id)];
    await prisma.vehicle.update({ where: { id: listing.vehicleId }, data: { verificationStatus: "PENDING" } });
    const response = await call(postOffer, shipper, { body: { direction: "SHIPPER_REQUEST", loadId: load.id, vehicleListingId: listing.id } });
    expect(response).toMatchObject({ status: 422, body: { error: { code: "VEHICLE_NOT_VERIFIED" } } });
  });
  it("A-08: tekliften sonra araç düzenlenip doğrulaması düşerse kabul 422; yeniden doğrulanınca 200", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const [load, vehicle] = [await createLoad(shipper.id), await createVehicle(carrier.id)];
    const offer = await call(postOffer, carrier, offerBody(load.id, vehicle.id));
    const edit = { plate: "32 DEG 777", bodyType: "FRIGORIFIK", maxTonnage: 22, documentNo: "SRC99999", coolingMinC: -25, coolingMaxC: 5 };
    expect((await call(patchVehicle, carrier, { params: { id: vehicle.id }, body: edit })).status).toBe(200);
    expect(await act(shipper, offer.body.id, "accept")).toMatchObject({ status: 422, body: { error: { code: "VEHICLE_NOT_VERIFIED" } } });
    expect(await statusOf(load.id)).toBe("TEKLIF_BEKLIYOR");
    expect(await prisma.shipment.count()).toBe(0);
    await prisma.vehicle.update({ where: { id: vehicle.id }, data: { verificationStatus: "VERIFIED" } });
    expect((await act(shipper, offer.body.id, "accept")).status).toBe(200);
  });
  it.each([
    ["ESLESTI", 409],
    ["YOLDA", 409],
    ["TESLIM_EDILDI", 200],
  ] as const)("A-11: araç %s durumunda başka sevkiyattayken teklif 201, kabul %s", async (status, expected) => {
    const { carrier, vehicle } = await createShipment(status);
    const shipper = await createUser("SHIPPER");
    const load = await createLoad(shipper.id);
    const offer = await call(postOffer, carrier, offerBody(load.id, vehicle.id));
    expect(offer.status).toBe(201);
    const response = await act(shipper, offer.body.id, "accept");
    expect(response.status).toBe(expected);
    if (expected === 409) {
      expect(response.body.error).toMatchObject({ code: "VEHICLE_IN_USE", message: expect.stringContaining("başka bir sevkiyatta") });
      expect(await offerStatus(offer.body.id)).toBe("PENDING");
    }
  });
  it("A-11: ilk sevkiyat iptal edilince bekleyen teklif kabul edilebilir", async () => {
    const first = await createShipment("ESLESTI");
    const shipper = await createUser("SHIPPER");
    const load = await createLoad(shipper.id);
    const offer = await call(postOffer, first.carrier, offerBody(load.id, first.vehicle.id));
    expect((await act(shipper, offer.body.id, "accept")).status).toBe(409);
    expect((await call(cancelShipment, first.shipper, { params: first.params, body: {} })).status).toBe(200);
    expect((await act(shipper, offer.body.id, "accept")).status).toBe(200);
  });
  it("A-11: aynı araca iki farklı yükte eşzamanlı kabulden yalnız biri geçer (10 tekrar)", async () => {
    for (let i = 0; i < 10; i++) {
      const carrier = await createUser("CARRIER");
      const vehicle = await createVehicle(carrier.id);
      const pairs = await Promise.all([1, 2].map(async () => {
        const shipper = await createUser("SHIPPER");
        const load = await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" });
        return { shipper, offer: await createOfferRow(load, vehicle) };
      }));
      const results = await Promise.allSettled(pairs.map((p) => acceptOffer({ ...p.shipper, role: "SHIPPER" }, p.offer.id)));
      expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
      expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { code: "VEHICLE_IN_USE" } });
      expect(await prisma.shipment.count({ where: { vehicleId: vehicle.id } })).toBe(1);
    }
  });
});

describe("TC-I-04 FR-06/FR-10 kabul ve teslim kodu görünürlüğü", () => {
  it("kabul → ESLESTI; kod yalnız yük sahibinde; diğer teklif reddedilir", async () => {
    const [shipper, carrier, rival] = [await createUser("SHIPPER"), await createUser("CARRIER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id);
    const send = async (c: { id: string }) => {
      const vehicle = await createVehicle(c.id);
      return call(postOffer, c, { body: { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id } });
    };
    const first = await send(carrier);
    expect(first.status).toBe(201);
    expect(await statusOf(load.id)).toBe("TEKLIF_BEKLIYOR");
    const second = await send(rival);

    expect((await act(carrier, first.body.id, "accept")).status).toBe(403);
    const accepted = await act(shipper, first.body.id, "accept");
    expect(accepted).toMatchObject({ status: 200, body: { status: "ACCEPTED", shipmentId: expect.any(String) } });
    expect(await statusOf(load.id)).toBe("ESLESTI");
    expect(await offerStatus(second.body.id)).toBe("REJECTED");

    const params = { id: accepted.body.shipmentId };
    const { deliveryCode } = await prisma.shipment.findUniqueOrThrow({ where: params });
    expect(deliveryCode).toMatch(/^\d{6}$/);
    expect((await call(getShipment, shipper, { params })).body.deliveryCode).toBe(deliveryCode);
    for (const handler of [getShipment, listOffers, listNotifications]) {
      const asCarrier = await call(handler, carrier, { params });
      expect(asCarrier.status).toBe(200);
      expect(asCarrier.raw).not.toContain(`"${deliveryCode}"`);
      expect(asCarrier.raw).not.toContain("deliveryCode");
    }
    expect((await call(getShipment, await createUser("ADMIN"), { params })).raw).not.toContain("deliveryCode");
    expect((await call(getShipment, rival, { params })).status).toBe(403);
  });
  it("UC-02 A1: yük sahibi boş araca talep açar, taşıyıcı onaylar; ilanın diğer talepleri kapanır", async () => {
    const [shipper, other, carrier] = [await createUser("SHIPPER"), await createUser("SHIPPER"), await createUser("CARRIER")];
    const listing = await vehicleListing(carrier.id);
    const request = async (s: { id: string }, loadId: string) =>
      call(postOffer, s, { body: { direction: "SHIPPER_REQUEST", loadId, vehicleListingId: listing.id } });
    const [load, otherLoad] = [await createLoad(shipper.id), await createLoad(other.id)];
    expect((await request(other, load.id)).status).toBe(403);
    const offer = await request(shipper, load.id);
    const competing = await request(other, otherLoad.id);
    expect((await call(listOffers, carrier)).body.every((o: { incoming: boolean }) => o.incoming)).toBe(true);
    expect((await act(carrier, offer.body.id, "accept")).status).toBe(200);
    expect((await prisma.vehicleListing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("MATCHED");
    expect(await offerStatus(competing.body.id)).toBe("REJECTED");
    expect(await statusOf(otherLoad.id)).toBe("ILAN_ACIK");
    expect((await request(other, otherLoad.id)).status).toBe(409);
  });
  it("UC-02 E2 / A-06: ret ve geri çekme sonrası ilan yeniden açılır", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id);
    const vehicle = await createVehicle(carrier.id);
    const body = { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id };
    const first = await call(postOffer, carrier, { body });
    expect((await call(postOffer, carrier, { body })).body.error.code).toBe("OFFER_DUPLICATE");
    expect((await act(shipper, first.body.id, "withdraw")).status).toBe(403);
    expect((await act(carrier, first.body.id, "withdraw")).status).toBe(200);
    expect(await statusOf(load.id)).toBe("ILAN_ACIK");
    expect((await act(shipper, first.body.id, "accept")).status).toBe(409);
    const second = await call(postOffer, carrier, { body });
    expect((await act(shipper, second.body.id, "reject")).status).toBe(200);
    expect(await statusOf(load.id)).toBe("ILAN_ACIK");
    expect((await act(shipper, second.body.id, "onayla")).status).toBe(400);
    expect((await act(shipper, "yok", "accept")).status).toBe(404);
  });
  it("boş araç ilanı iptal edilince bekleyen talep kapanır", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const listing = await vehicleListing(carrier.id);
    const load = await createLoad(shipper.id);
    await call(postOffer, shipper, { body: { direction: "SHIPPER_REQUEST", loadId: load.id, vehicleListingId: listing.id } });
    expect(await statusOf(load.id)).toBe("TEKLIF_BEKLIYOR");
    await call(cancelVehicleListing, carrier, { params: { id: listing.id } });
    expect(await statusOf(load.id)).toBe("ILAN_ACIK");
  });
  it("yön/rol uyuşmazlığı 403; başkasının aracı 404; yükleme tarihi geçmiş ilan 409", async () => {
    const [shipper, carrier, other] = [await createUser("SHIPPER"), await createUser("CARRIER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id);
    const vehicle = await createVehicle(carrier.id);
    const body = { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id };
    expect((await call(postOffer, shipper, { body })).status).toBe(403);
    expect((await call(postOffer, other, { body })).status).toBe(404);
    expect((await call(postOffer, shipper, { body: { direction: "SHIPPER_REQUEST", loadId: load.id, vehicleListingId: "yok" } })).status).toBe(404);
    const past = await createLoad(shipper.id, { loadingAt: fromNow(-HOUR) });
    expect((await call(postOffer, carrier, { body: { ...body, loadId: past.id } })).body.error.code).toBe("LISTING_NOT_AVAILABLE");
    const { load: matched } = await createShipment("ESLESTI");
    expect((await call(postOffer, carrier, { body: { ...body, loadId: matched.id } })).body.error.code).toBe("INVALID_TRANSITION");
  });
  it("teklif bildirimi alıcıya gider ve okundu işaretlenir", async () => {
    const [shipper, carrier] = [await createUser("SHIPPER"), await createUser("CARRIER")];
    const load = await createLoad(shipper.id);
    await call(postOffer, carrier, { body: { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: (await createVehicle(carrier.id)).id } });
    expect((await call(listNotifications, shipper)).body).toMatchObject({ unread: 1, items: [{ type: "OFFER_RECEIVED" }] });
    expect((await call(readNotifications, shipper)).body.updated).toBe(1);
    expect((await call(listNotifications, shipper)).body.unread).toBe(0);
  });
});

describe("TC-I-12 FR-06 eşzamanlı çift kabul (yarış)", () => {
  it("aynı yüke iki kabulden yalnız biri başarılı olur (10 tekrar)", async () => {
    for (let round = 0; round < 10; round++) {
      const shipper = await createUser("SHIPPER");
      const load = await createLoad(shipper.id, { status: "TEKLIF_BEKLIYOR" });
      const offers = await Promise.all([1, 2].map(async () => createOfferRow(load, await createVehicle((await createUser("CARRIER")).id))));
      const results = await Promise.all(offers.map((o) => act(shipper, o.id, "accept")));
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await prisma.shipment.count({ where: { loadId: load.id } })).toBe(1);
      expect((await Promise.all(offers.map((o) => offerStatus(o.id)))).sort()).toEqual(["ACCEPTED", "REJECTED"]);
      expect(await statusOf(load.id)).toBe("ESLESTI");
    }
  });
  it("aynı boş araç ilanına iki farklı yük için eşzamanlı onay: yalnız biri (5 tekrar)", async () => {
    for (let round = 0; round < 5; round++) {
      const carrier = await createUser("CARRIER");
      const listing = await vehicleListing(carrier.id);
      const requests = await Promise.all([1, 2].map(async () => {
        const load = await createLoad((await createUser("SHIPPER")).id, { status: "TEKLIF_BEKLIYOR" });
        return createOfferRow(load, { id: listing.vehicleId, carrierId: carrier.id }, { direction: "SHIPPER_REQUEST", vehicleListingId: listing.id });
      }));
      const results = await Promise.all(requests.map((o) => act(carrier, o.id, "accept")));
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await prisma.shipment.count({ where: { carrierId: carrier.id } })).toBe(1);
    }
  });
});
