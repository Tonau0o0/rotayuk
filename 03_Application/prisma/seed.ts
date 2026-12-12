import "dotenv/config";
import type { BodyType } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { prisma } from "../src/lib/db";
import { syntheticRadars, syntheticRestStops } from "../src/lib/geo/synthetic-data";

/** Demo verisi: tamamı sentetiktir. Tüm hesapların parolası README'de yayımlanır. */
const PASSWORD = "Rota1234";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const at = (ms: number) => new Date(Date.now() + ms);

async function clear() {
  await prisma.user.deleteMany();
  await prisma.radarPoint.deleteMany();
  await prisma.restStop.deleteMany();
}

async function createUser(name: string, email: string, role: "ADMIN" | "CARRIER" | "SHIPPER", passwordHash: string) {
  return prisma.user.create({ data: { name, email, role, passwordHash } });
}

interface Party { id: string }

/** Geçmişte tamamlanmış ve iki tarafça puanlanmış sevkiyat. */
async function completedShipment(shipper: Party, carrier: Party, vehicleId: string, ratings: { carrier: number; shipper: number }, daysAgo: number) {
  const load = await prisma.loadListing.create({
    data: { shipperId: shipper.id, originCity: "Konya", destinationCity: "Ankara", cargoType: "GENEL", weightTons: 10, loadingAt: at(-daysAgo * DAY), status: "TAMAMLANDI" },
  });
  const offer = await prisma.offer.create({
    data: { direction: "CARRIER_OFFER", loadId: load.id, vehicleId, carrierId: carrier.id, shipperId: shipper.id, status: "ACCEPTED" },
  });
  const deliveredAt = at(-daysAgo * DAY + 8 * HOUR);
  await prisma.shipment.create({
    data: {
      loadId: load.id, offerId: offer.id, shipperId: shipper.id, carrierId: carrier.id, vehicleId, deliveryCode: "000000",
      matchedAt: at(-(daysAgo + 1) * DAY), departedAt: at(-daysAgo * DAY), deliveredAt, completedAt: deliveredAt,
      reviews: {
        create: [
          { authorId: shipper.id, targetId: carrier.id, rating: ratings.carrier, comment: "Zamanında teslim edildi." },
          { authorId: carrier.id, targetId: shipper.id, rating: ratings.shipper, comment: "Yükleme sorunsuzdu." },
        ],
      },
    },
  });
}

async function refreshRatings() {
  const groups = await prisma.review.groupBy({ by: ["targetId"], _avg: { rating: true }, _count: true });
  for (const g of groups) {
    await prisma.user.update({ where: { id: g.targetId }, data: { ratingAvg: g._avg.rating ?? 0, ratingCount: g._count } });
  }
}

async function main() {
  console.log("Demo verisi yükleniyor (mevcut uygulama verisi silinir) …");
  await clear();
  const hash = await hashPassword(PASSWORD);

  await createUser("Sistem Yöneticisi", "admin@rotayuk.test", "ADMIN", hash);
  const [ayse, mehmet, zeynep] = await Promise.all([
    createUser("Ayşe Demir (Göller Gıda)", "yuk1@rotayuk.test", "SHIPPER", hash),
    createUser("Mehmet Kaya (Kaya İnşaat)", "yuk2@rotayuk.test", "SHIPPER", hash),
    createUser("Zeynep Aydın (Ege Kimya)", "yuk3@rotayuk.test", "SHIPPER", hash),
  ]);
  const [ali, hasan, fatma] = await Promise.all([
    createUser("Ali Yılmaz", "sofor1@rotayuk.test", "CARRIER", hash),
    createUser("Hasan Çelik", "sofor2@rotayuk.test", "CARRIER", hash),
    createUser("Fatma Şahin", "sofor3@rotayuk.test", "CARRIER", hash),
  ]);

  const vehicle = (carrierId: string, plate: string, bodyType: BodyType, maxTonnage: number, documentNo: string, cooling?: [number, number]) =>
    prisma.vehicle.create({
      data: { carrierId, plate, bodyType, maxTonnage, documentNo, coolingMinC: cooling?.[0], coolingMaxC: cooling?.[1], verificationStatus: "VERIFIED" },
    });
  const frigo = await vehicle(ali.id, "32 RY 101", "FRIGORIFIK", 24, "SRC432101", [-25, 5]);
  const tenteli = await vehicle(hasan.id, "34 RY 202", "TENTELI", 18, "K1T34202");
  const adr = await vehicle(fatma.id, "35 RY 303", "ADR", 20, "SRC535303");
  await vehicle(fatma.id, "06 RY 404", "DAMPERLI", 30, "K1D06404");

  await completedShipment(ayse, ali, frigo.id, { carrier: 5, shipper: 5 }, 30);
  await completedShipment(mehmet, ali, frigo.id, { carrier: 4, shipper: 4 }, 25);
  await completedShipment(ayse, hasan, tenteli.id, { carrier: 3, shipper: 4 }, 20);
  await completedShipment(zeynep, fatma, adr.id, { carrier: 5, shipper: 3 }, 15);
  await refreshRatings();

  await prisma.loadListing.createMany({
    data: [
      { shipperId: ayse.id, originCity: "Isparta", destinationCity: "İstanbul", cargoType: "DONMUS_GIDA", weightTons: 18, loadingAt: at(3 * DAY), requiredBodyType: "FRIGORIFIK", requiresColdChain: true, requiredTempC: -18 },
      { shipperId: ayse.id, originCity: "Isparta", destinationCity: "Antalya", cargoType: "GIDA", weightTons: 12, loadingAt: at(4 * DAY), requiredBodyType: "FRIGORIFIK", requiresColdChain: true, requiredTempC: 4 },
      { shipperId: mehmet.id, originCity: "Isparta", destinationCity: "İstanbul", cargoType: "INSAAT", weightTons: 16, loadingAt: at(5 * DAY), requiredBodyType: "TENTELI" },
      { shipperId: mehmet.id, originCity: "Ankara", destinationCity: "Konya", cargoType: "DOKME", weightTons: 28, loadingAt: at(6 * DAY), requiredBodyType: "DAMPERLI" },
      { shipperId: zeynep.id, originCity: "İzmir", destinationCity: "Kocaeli", cargoType: "TEHLIKELI_MADDE", weightTons: 14, loadingAt: at(3 * DAY), requiredBodyType: "ADR", requiresAdr: true },
      { shipperId: zeynep.id, originCity: "İzmir", destinationCity: "Ankara", cargoType: "GENEL", weightTons: 8, loadingAt: at(7 * DAY) },
    ],
  });
  await prisma.vehicleListing.createMany({
    data: [
      { carrierId: ali.id, vehicleId: frigo.id, originCity: "Isparta", destinationCity: "İstanbul", availableFrom: at(2 * DAY), availableTo: at(6 * DAY) },
      { carrierId: hasan.id, vehicleId: tenteli.id, originCity: "İstanbul", destinationCity: "Ankara", availableFrom: at(1 * DAY), availableTo: at(4 * DAY) },
      { carrierId: fatma.id, vehicleId: adr.id, originCity: "İzmir", destinationCity: "Kocaeli", availableFrom: at(2 * DAY), availableTo: at(5 * DAY) },
    ],
  });

  await prisma.restStop.createMany({ data: syntheticRestStops(500) });
  await prisma.radarPoint.createMany({
    data: syntheticRadars(60, 11).map(({ type, lat, lng, description, speedLimit }, i) => ({ type, lat, lng, description, speedLimit, status: i % 10 === 0 ? ("PENDING" as const) : ("VERIFIED" as const) })),
  });

  const counts = {
    users: await prisma.user.count(), vehicles: await prisma.vehicle.count(), loads: await prisma.loadListing.count(),
    vehicleListings: await prisma.vehicleListing.count(), restStops: await prisma.restStop.count(), radarPoints: await prisma.radarPoint.count(),
  };
  console.log("Tamamlandı:", counts, `| demo parolası: ${PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
