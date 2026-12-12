/**
 * Demo seed: 3 carriers (with public profiles), 5 vehicles, 10 listings
 * (Turkish cities), 3 shippers, 1 admin, a handful of bookings in different
 * states and one "Kiralandı" vehicle block. Vehicles have no photos: the UI
 * shows a placeholder.
 *
 * WARNING: wipes all existing data (and uploaded files) first. Run with `npm run db:seed`.
 */
import "dotenv/config";
import { rm } from "node:fs/promises";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import {
  PrismaClient,
  type BookingStatus,
  type CargoType,
  type PriceType,
  type VehicleType,
} from "../src/generated/prisma/client";

export const DEMO_PASSWORD = "Demo1234!";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

/** Date `days` from today at HH:MM Türkiye time (UTC+3). */
function trDate(days: number, hour: number, minute = 0): Date {
  const todayTr = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const base = new Date(`${todayTr}T00:00:00+03:00`);
  return new Date(base.getTime() + days * 86_400_000 + (hour * 60 + minute) * 60_000);
}

const addHours = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000);

async function main() {
  console.log("Seeding … (existing data will be removed)");

  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.review.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.capacityListing.deleteMany(),
    prisma.vehiclePhoto.deleteMany(),
    prisma.vehicleBlock.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // Uploaded photos/logos belonged to the wiped rows.
  await rm(path.resolve(process.cwd(), "uploads"), { recursive: true, force: true });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // ---------------------------------------------------------------- users
  type Profile = { companyName: string; city: string; bio: string };
  const mkUser = (
    name: string,
    email: string,
    phone: string,
    role: "CARRIER" | "SHIPPER" | "ADMIN",
    profile?: Profile,
  ) => prisma.user.create({ data: { name, email, phone, role, passwordHash, ...profile } });

  const admin = await mkUser("Platform Yöneticisi", "admin@demo.test", "05000000000", "ADMIN");

  const anadolu = await mkUser("Mehmet Yılmaz", "tasiyici1@demo.test", "05321112233", "CARRIER", {
    companyName: "Anadolu Lojistik",
    city: "İstanbul",
    bio: "2009'dan beri İstanbul–Ankara–İzmir hattında parsiyel ve komple taşımacılık. Tuzla'da depomuz ve forkliftimiz var.",
  });
  const ege = await mkUser("Ayşe Demir", "tasiyici2@demo.test", "05332223344", "CARRIER", {
    companyName: "Ege Nakliyat",
    city: "İzmir",
    bio: "Ege ve Akdeniz bölgesinde e-ticaret kolisi ve gıda dağıtımı. Dönüş seferlerinde uygun fiyat.",
  });
  const karadeniz = await mkUser("Hasan Kaya", "tasiyici3@demo.test", "05343334455", "CARRIER", {
    companyName: "Karadeniz Taşımacılık",
    city: "Trabzon",
    bio: "Panelvan ile Karadeniz–İç Anadolu arası hızlı parsiyel taşıma. Fındık sezonunda kuru gıda.",
  });

  const zeynep = await mkUser("Zeynep Arslan (Arslan Tekstil)", "yuksahibi1@demo.test", "05354445566", "SHIPPER");
  const emre = await mkUser("Emre Çelik (Çelik Mobilya)", "yuksahibi2@demo.test", "05365556677", "SHIPPER");
  const elif = await mkUser("Elif Şahin (Şahin E-Ticaret)", "yuksahibi3@demo.test", "05376667788", "SHIPPER");

  // ------------------------------------------------------------- vehicles
  const mkVehicle = (
    carrierId: string,
    plate: string,
    type: VehicleType,
    totalVolumeM3: number,
    maxWeightKg: number,
    dims: [number, number, number],
  ) =>
    prisma.vehicle.create({
      data: {
        carrierId,
        plate,
        type,
        totalVolumeM3,
        maxWeightKg,
        lengthCm: dims[0],
        widthCm: dims[1],
        heightCm: dims[2],
      },
    });

  const tir = await mkVehicle(anadolu.id, "34 ABC 123", "TRUCK_TRAILER", 90, 24000, [1360, 245, 270]);
  const anadoluTruck = await mkVehicle(anadolu.id, "34 KLM 456", "TRUCK", 45, 12000, [750, 245, 245]);
  const egeTruck = await mkVehicle(ege.id, "35 EGE 350", "TRUCK", 40, 10000, [720, 240, 235]);
  const egeVan = await mkVehicle(ege.id, "35 DEF 789", "LIGHT_TRUCK", 18, 3500, [450, 210, 200]);
  const karadenizVan = await mkVehicle(karadeniz.id, "61 TRB 610", "PANEL_VAN", 12, 1500, [370, 175, 190]);

  // ------------------------------------------------------------- listings
  type ListingSeed = {
    carrierId: string;
    vehicleId: string;
    from: string;
    to: string;
    stops?: string[];
    departure: Date;
    durationH: number;
    volume: number;
    weight: number;
    priceType: PriceType;
    price: number;
    cargo?: CargoType[];
    notes?: string;
    status?: "ACTIVE" | "COMPLETED";
  };

  const mkListing = (s: ListingSeed) =>
    prisma.capacityListing.create({
      data: {
        carrierId: s.carrierId,
        vehicleId: s.vehicleId,
        originCity: s.from,
        destinationCity: s.to,
        stops: s.stops ?? [],
        departureAt: s.departure,
        arrivalAt: addHours(s.departure, s.durationH),
        emptyVolumeM3: s.volume,
        emptyWeightKg: s.weight,
        remainingVolumeM3: s.volume,
        remainingWeightKg: s.weight,
        priceType: s.priceType,
        price: s.price,
        acceptedCargoTypes: s.cargo ?? [],
        notes: s.notes ?? null,
        status: s.status ?? "ACTIVE",
      },
    });

  const istAnk = await mkListing({
    carrierId: anadolu.id, vehicleId: tir.id, from: "İstanbul", to: "Ankara", stops: ["Kocaeli", "Bolu"],
    departure: trDate(2, 8), durationH: 6, volume: 30, weight: 8000, priceType: "PER_M3", price: 450,
    notes: "Tuzla deposundan yükleme. Forklift mevcut.",
  });
  await mkListing({
    carrierId: anadolu.id, vehicleId: anadoluTruck.id, from: "İstanbul", to: "İzmir", stops: ["Bursa"],
    departure: trDate(3, 22), durationH: 7, volume: 15, weight: 4000, priceType: "PER_KG", price: 1.2,
    cargo: ["PALLET", "PARCEL", "TEXTILE", "GENERAL"],
  });
  await mkListing({
    carrierId: anadolu.id, vehicleId: tir.id, from: "Ankara", to: "İstanbul",
    departure: trDate(5, 7), durationH: 6, volume: 60, weight: 15000, priceType: "PER_M3", price: 380,
    notes: "Dönüş seferi — boş dönmemek için uygun fiyat.",
  });
  await mkListing({
    carrierId: anadolu.id, vehicleId: anadoluTruck.id, from: "Bursa", to: "Ankara",
    departure: trDate(1, 14), durationH: 5, volume: 10, weight: 3000, priceType: "PER_M3", price: 400,
    cargo: ["PALLET", "PARCEL"],
  });
  const izmIst = await mkListing({
    carrierId: ege.id, vehicleId: egeTruck.id, from: "İzmir", to: "İstanbul",
    departure: trDate(2, 9), durationH: 7, volume: 20, weight: 5000, priceType: "PER_M3", price: 420,
  });
  const izmAnt = await mkListing({
    carrierId: ege.id, vehicleId: egeVan.id, from: "İzmir", to: "Antalya", stops: ["Aydın", "Denizli"],
    departure: trDate(4, 6, 30), durationH: 7, volume: 8, weight: 1500, priceType: "FIXED", price: 3500,
    cargo: ["PARCEL", "FOOD", "GENERAL"],
  });
  await mkListing({
    carrierId: ege.id, vehicleId: egeTruck.id, from: "İzmir", to: "Ankara", stops: ["Manisa", "Uşak", "Afyonkarahisar"],
    departure: trDate(6, 10), durationH: 8, volume: 25, weight: 6000, priceType: "PER_KG", price: 1,
  });
  await mkListing({
    carrierId: karadeniz.id, vehicleId: karadenizVan.id, from: "Trabzon", to: "İstanbul", stops: ["Samsun"],
    departure: trDate(3, 5), durationH: 14, volume: 6, weight: 800, priceType: "PER_M3", price: 600,
    cargo: ["PARCEL", "FOOD", "TEXTILE"], notes: "Fındık sezonu — kuru gıda kabul edilir.",
  });
  await mkListing({
    carrierId: karadeniz.id, vehicleId: karadenizVan.id, from: "Samsun", to: "Ankara",
    departure: trDate(7, 8), durationH: 6, volume: 10, weight: 1200, priceType: "FIXED", price: 4000,
  });
  const pastAnkKon = await mkListing({
    carrierId: karadeniz.id, vehicleId: karadenizVan.id, from: "Ankara", to: "Konya",
    departure: trDate(-5, 9), durationH: 4, volume: 8, weight: 1000, priceType: "PER_M3", price: 500,
    status: "COMPLETED",
  });

  // ------------------------------------------------------------- bookings
  const mkBooking = (
    listingId: string,
    shipperId: string,
    volumeM3: number,
    weightKg: number,
    cargoType: CargoType,
    status: BookingStatus,
    description?: string,
  ) =>
    prisma.booking.create({
      data: { listingId, shipperId, volumeM3, weightKg, cargoType, status, description: description ?? null },
    });

  // Pending request (carrier sees it under "Gelen Talepler")
  await mkBooking(istAnk.id, zeynep.id, 4, 900, "TEXTILE", "PENDING", "12 koli kumaş topu, istiflenebilir.");
  // Approved booking → capacity already deducted
  await mkBooking(istAnk.id, emre.id, 6, 1500, "FURNITURE", "APPROVED", "Yatak odası takımı, battaniyeyle sarılı.");
  await prisma.capacityListing.update({
    where: { id: istAnk.id },
    data: { remainingVolumeM3: 30 - 6, remainingWeightKg: 8000 - 1500 },
  });
  await mkBooking(izmIst.id, elif.id, 2, 300, "PARCEL", "PENDING", "E-ticaret kolileri, 25 adet.");

  // Completed trip, reviewed by the shipper (reviews are one-way: shipper → carrier)
  const delivered = await mkBooking(pastAnkKon.id, emre.id, 3, 500, "FURNITURE", "DELIVERED");
  await prisma.capacityListing.update({
    where: { id: pastAnkKon.id },
    data: { remainingVolumeM3: 8 - 3, remainingWeightKg: 1000 - 500 },
  });
  await prisma.review.create({
    data: { bookingId: delivered.id, authorId: emre.id, targetId: karadeniz.id, rating: 5, comment: "Zamanında ve özenli teslimat." },
  });
  await prisma.user.update({ where: { id: karadeniz.id }, data: { ratingAvg: 5, ratingCount: 1 } });

  // ------------------------------------------------------- vehicle block
  // Ege's light truck is rented out until day 5 → its İzmir → Antalya listing (day 4) is INACTIVE.
  const rentedUntil = trDate(5, 18);
  await prisma.vehicleBlock.create({
    data: { vehicleId: egeVan.id, startAt: trDate(-1, 9), endAt: rentedUntil, reason: "RENTED", note: "Kısa dönem kiralama" },
  });
  await prisma.capacityListing.update({
    where: { id: izmAnt.id },
    data: { status: "INACTIVE", inactiveUntil: rentedUntil, inactiveReason: "RENTED" },
  });

  // ------------------------------------------------------------- notifications
  await prisma.notification.createMany({
    data: [
      { userId: anadolu.id, type: "BOOKING_REQUESTED", message: "İstanbul → Ankara ilanınıza yeni rezervasyon talebi: 4 m³ / 900 kg.", link: "/carrier/bookings" },
      { userId: ege.id, type: "BOOKING_REQUESTED", message: "İzmir → İstanbul ilanınıza yeni rezervasyon talebi: 2 m³ / 300 kg.", link: "/carrier/bookings" },
      { userId: emre.id, type: "BOOKING_APPROVED", message: "İstanbul → Ankara rezervasyonunuz onaylandı.", link: "/shipper/bookings" },
    ],
  });

  const counts = {
    users: await prisma.user.count(),
    vehicles: await prisma.vehicle.count(),
    listings: await prisma.capacityListing.count(),
    bookings: await prisma.booking.count(),
    vehicleBlocks: await prisma.vehicleBlock.count(),
  };
  console.log("Done:", counts, `(admin: ${admin.email})`);
  console.log(`All demo accounts use the password: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
