import "dotenv/config";
import { TURKISH_CITIES } from "../src/lib/constants/cities";
import { BODY_TYPES, CARGO_TYPES } from "../src/lib/domain/types";
import { prisma } from "../src/lib/db";
import { seededRandom } from "../src/lib/geo/synthetic-data";

/**
 * NFR-01 yük testi verisi: 1.000 ilan (500 yük + 500 boş araç). Önce `npm run db:seed` çalışmalıdır.
 * Yeniden çalıştırmak önceki performans verisini silip yeniden üretir.
 */
const DAY = 24 * 60 * 60 * 1000;
const PER_KIND = 500;
const PERF_DOMAIN = "@perf.rotayuk.test";

async function main() {
  const random = seededRandom(1000);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(random() * xs.length)];
  const tons = () => Math.round((1 + random() * 39) * 10) / 10;
  const route = () => {
    const originCity = pick(TURKISH_CITIES);
    const destinationCity = pick(TURKISH_CITIES.filter((c) => c !== originCity));
    return { originCity, destinationCity };
  };

  await prisma.user.deleteMany({ where: { email: { endsWith: PERF_DOMAIN } } });
  const makeUsers = async (role: "SHIPPER" | "CARRIER") => {
    await prisma.user.createMany({
      data: Array.from({ length: 50 }, (_, i) => ({
        name: `Perf ${role} ${i}`, email: `${role.toLowerCase()}${i}${PERF_DOMAIN}`, role,
        passwordHash: "!", // bu hesaplarla giriş yapılamaz
        ratingAvg: Math.round((1 + random() * 4) * 10) / 10, ratingCount: 10,
      })),
    });
    return prisma.user.findMany({ where: { email: { endsWith: PERF_DOMAIN }, role }, orderBy: { email: "asc" }, select: { id: true } });
  };
  const shippers = await makeUsers("SHIPPER");
  const carriers = await makeUsers("CARRIER");

  await prisma.loadListing.createMany({
    data: Array.from({ length: PER_KIND }, () => {
      const requiredBodyType = random() < 0.7 ? pick(BODY_TYPES) : null;
      const requiresColdChain = requiredBodyType === "FRIGORIFIK" && random() < 0.7;
      return {
        ...route(), shipperId: pick(shippers).id, cargoType: pick(CARGO_TYPES), weightTons: tons(), loadingAt: new Date(Date.now() + (1 + random() * 60) * DAY),
        requiredBodyType, requiresColdChain, requiredTempC: requiresColdChain ? -18 : null, requiresAdr: requiredBodyType === "ADR",
      };
    }),
  });

  const vehicles = await prisma.vehicle.createManyAndReturn({
    data: Array.from({ length: 100 }, (_, i) => {
      const bodyType = pick(BODY_TYPES);
      const cooled = bodyType === "FRIGORIFIK";
      return { carrierId: carriers[i % carriers.length].id, plate: `99 PERF ${i}`, bodyType, maxTonnage: tons(), documentNo: `PERF${i}00`, coolingMinC: cooled ? -25 : null, coolingMaxC: cooled ? 5 : null };
    }),
    select: { id: true, carrierId: true },
  });
  await prisma.vehicleListing.createMany({
    data: Array.from({ length: PER_KIND }, () => {
      const vehicle = pick(vehicles);
      const start = Date.now() + (1 + random() * 60) * DAY;
      return { ...route(), vehicleId: vehicle.id, carrierId: vehicle.carrierId, availableFrom: new Date(start), availableTo: new Date(start + 5 * DAY) };
    }),
  });
  console.log(`Performans verisi hazır: ${PER_KIND} yük ilanı + ${PER_KIND} boş araç ilanı.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
