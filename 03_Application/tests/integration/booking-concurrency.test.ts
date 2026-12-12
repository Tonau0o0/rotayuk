import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import type { Actor } from "@/server/actor";
import {
  approveBooking,
  cancelBooking,
  createBooking,
  updateBookingStatus,
} from "@/server/services/booking-service";
import { createReview } from "@/server/services/review-service";

/**
 * Verifies the critical business rules against a real PostgreSQL:
 * concurrent approvals never overbook, FULL is set automatically, and
 * cancellations release capacity.
 */

const RUN = randomUUID().slice(0, 8);
const DAY = 24 * 60 * 60 * 1000;
const createdUserIds: string[] = [];

let carrier: Actor;
let shippers: Actor[];
let vehicleId: string;

async function makeUser(role: "CARRIER" | "SHIPPER", n: number): Promise<Actor> {
  const user = await prisma.user.create({
    data: { name: `IT ${role} ${n}`, email: `it-${RUN}-${role}-${n}@test.local`, role, passwordHash: "x" },
  });
  createdUserIds.push(user.id);
  return { id: user.id, role };
}

async function makeListing(volumeM3: number, weightKg: number, departureInDays = 2) {
  const departureAt = new Date(Date.now() + departureInDays * DAY);
  return prisma.capacityListing.create({
    data: {
      vehicleId,
      carrierId: carrier.id,
      originCity: "İstanbul",
      destinationCity: "Ankara",
      departureAt,
      arrivalAt: new Date(departureAt.getTime() + 8 * 60 * 60 * 1000),
      emptyVolumeM3: volumeM3,
      emptyWeightKg: weightKg,
      remainingVolumeM3: volumeM3,
      remainingWeightKg: weightKg,
      priceType: "PER_M3",
      price: 400,
    },
  });
}

async function makePendingBookings(listingId: string, count: number, volumeM3: number, weightKg: number) {
  const bookings = [];
  for (let i = 0; i < count; i++) {
    bookings.push(
      await createBooking(shippers[i % shippers.length], {
        listingId,
        volumeM3,
        weightKg,
        cargoType: "PALLET",
        isFragile: false,
      }),
    );
  }
  return bookings;
}

beforeAll(async () => {
  carrier = await makeUser("CARRIER", 1);
  shippers = await Promise.all([1, 2, 3].map((n) => makeUser("SHIPPER", n)));
  const vehicle = await prisma.vehicle.create({
    data: {
      carrierId: carrier.id,
      plate: `99 IT ${Math.floor(Math.random() * 90000) + 10000}`,
      type: "TRUCK",
      totalVolumeM3: 100,
      maxWeightKg: 20000,
    },
  });
  vehicleId = vehicle.id;
});

afterAll(async () => {
  await prisma.capacityListing.deleteMany({ where: { carrierId: { in: createdUserIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await prisma.$disconnect();
});

describe("approveBooking under concurrency", () => {
  it("never overbooks when volume is the bottleneck (20 parallel approvals, 10 fit)", async () => {
    const listing = await makeListing(10, 10_000);
    const bookings = await makePendingBookings(listing.id, 20, 1, 100);

    const results = await Promise.allSettled(bookings.map((b) => approveBooking(carrier, b.id)));
    const approved = results.filter((r) => r.status === "fulfilled");
    expect(approved).toHaveLength(10);

    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.remainingVolumeM3.toNumber()).toBe(0);
    expect(fresh.status).toBe("FULL");

    const approvedInDb = await prisma.booking.findMany({ where: { listingId: listing.id, status: "APPROVED" } });
    const used = approvedInDb.reduce((sum, b) => sum + b.volumeM3.toNumber(), 0);
    expect(approvedInDb).toHaveLength(10);
    expect(used).toBeLessThanOrEqual(10);

    // Every request that did not fit was auto-rejected; none left pending.
    expect(await prisma.booking.count({ where: { listingId: listing.id, status: "PENDING" } })).toBe(0);
  });

  it("never overbooks when weight is the bottleneck (volume alone would allow more)", async () => {
    const listing = await makeListing(50, 500);
    const bookings = await makePendingBookings(listing.id, 12, 1, 100);

    const results = await Promise.allSettled(bookings.map((b) => approveBooking(carrier, b.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);

    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.remainingWeightKg).toBe(0);
    expect(fresh.remainingVolumeM3.toNumber()).toBe(45);
    expect(fresh.status).toBe("FULL");
  });

  it("mixed sizes: approved total never exceeds capacity in either dimension", async () => {
    const listing = await makeListing(7.5, 1500);
    const sizes = [
      [2.5, 400], [3, 700], [1.25, 300], [4, 200], [0.75, 900], [2, 500], [1, 100], [3.5, 650],
    ] as const;
    const bookings = [];
    for (const [v, w] of sizes) bookings.push(...(await makePendingBookings(listing.id, 1, v, w)));

    await Promise.allSettled(bookings.map((b) => approveBooking(carrier, b.id)));

    const approvedInDb = await prisma.booking.findMany({ where: { listingId: listing.id, status: "APPROVED" } });
    const usedVolume = approvedInDb.reduce((s, b) => s + b.volumeM3.toNumber(), 0);
    const usedWeight = approvedInDb.reduce((s, b) => s + b.weightKg, 0);
    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });

    expect(usedVolume).toBeLessThanOrEqual(7.5);
    expect(usedWeight).toBeLessThanOrEqual(1500);
    expect(fresh.remainingVolumeM3.toNumber()).toBeCloseTo(7.5 - usedVolume, 2);
    expect(fresh.remainingWeightKg).toBe(1500 - usedWeight);
  });

  it("the same booking approved twice in parallel is applied exactly once", async () => {
    const listing = await makeListing(10, 1000);
    const [booking] = await makePendingBookings(listing.id, 1, 2, 200);

    const results = await Promise.allSettled([
      approveBooking(carrier, booking.id),
      approveBooking(carrier, booking.id),
      approveBooking(carrier, booking.id),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);

    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.remainingVolumeM3.toNumber()).toBe(8);
    expect(fresh.remainingWeightKg).toBe(800);
  });
});

describe("booking lifecycle", () => {
  it("cancelling an approved booking releases capacity and re-opens a FULL listing", async () => {
    const listing = await makeListing(2, 200);
    const [booking] = await makePendingBookings(listing.id, 1, 2, 200);
    await approveBooking(carrier, booking.id);
    expect((await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("FULL");

    await cancelBooking(shippers[0], booking.id);
    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.status).toBe("ACTIVE");
    expect(fresh.remainingVolumeM3.toNumber()).toBe(2);
    expect(fresh.remainingWeightKg).toBe(200);
  });

  it("pending requests do not consume capacity", async () => {
    const listing = await makeListing(5, 500);
    await makePendingBookings(listing.id, 3, 4, 400);
    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.remainingVolumeM3.toNumber()).toBe(5);
  });

  it("rejects booking a past-dated listing", async () => {
    const listing = await makeListing(5, 500, -1);
    await expect(makePendingBookings(listing.id, 1, 1, 10)).rejects.toMatchObject({ code: "LISTING_DEPARTED" });
  });

  it("other carriers cannot approve (404, no leak)", async () => {
    const listing = await makeListing(5, 500);
    const [booking] = await makePendingBookings(listing.id, 1, 1, 10);
    const otherCarrier = await makeUser("CARRIER", 2);
    await expect(approveBooking(otherCarrier, booking.id)).rejects.toMatchObject({ status: 404 });
  });

  it("full trip → delivered → shipper reviews carrier once; carrier cannot review shipper", async () => {
    const listing = await makeListing(5, 500);
    const [booking] = await makePendingBookings(listing.id, 1, 1, 100);
    const shipper = shippers.find((s) => s.id === booking.shipperId)!;
    await approveBooking(carrier, booking.id);
    await updateBookingStatus(carrier, booking.id, "LOADED");
    // Once loaded, the shipment can no longer be cancelled.
    await expect(cancelBooking(shipper, booking.id)).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION" });
    await updateBookingStatus(carrier, booking.id, "IN_TRANSIT");
    await updateBookingStatus(carrier, booking.id, "DELIVERED");

    await createReview(shipper, { bookingId: booking.id, rating: 5 });
    await expect(createReview(carrier, { bookingId: booking.id, rating: 4 })).rejects.toMatchObject({ status: 403 });
    await expect(createReview(shipper, { bookingId: booking.id, rating: 1 })).rejects.toMatchObject({ status: 409 });

    const shipperRow = await prisma.user.findUniqueOrThrow({ where: { id: shipper.id } });
    expect(shipperRow.ratingCount).toBe(0);

    const carrierRow = await prisma.user.findUniqueOrThrow({ where: { id: carrier.id } });
    expect(carrierRow.ratingCount).toBe(1);
    expect(carrierRow.ratingAvg).toBe(5);
  });
});
