import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TurkishCity as City } from "@/lib/constants/cities";
import { prisma } from "@/lib/db";
import type { Actor } from "@/server/actor";
import { approveBooking, createBooking } from "@/server/services/booking-service";
import { createListing, searchListings } from "@/server/services/listing-service";
import {
  createVehicleBlock,
  deleteVehicleBlock,
  endVehicleBlockNow,
  VEHICLE_UNAVAILABLE_REASON,
} from "@/server/services/vehicle-block-service";

/**
 * Vehicle blocks ("kullanım dışı" kayıtları) against a real PostgreSQL:
 * committed cargo is never abandoned, overlapping open listings become
 * INACTIVE (pending requests rejected), and they come back when the block goes.
 */

const RUN = randomUUID().slice(0, 8);
const H = 60 * 60 * 1000;
const D = 24 * H;
const createdUserIds: string[] = [];

let carrier: Actor;
let shipper: Actor;
let plateSeq = 0;

async function makeUser(role: "CARRIER" | "SHIPPER", n: number): Promise<Actor> {
  const user = await prisma.user.create({
    data: { name: `IT ${role} ${n}`, email: `it-blk-${RUN}-${role}-${n}@test.local`, role, passwordHash: "x" },
  });
  createdUserIds.push(user.id);
  return { id: user.id, role };
}

/** Every test gets its own vehicle, so calendars never interfere. */
async function makeVehicle(): Promise<string> {
  const v = await prisma.vehicle.create({
    data: {
      carrierId: carrier.id,
      plate: `IT-${RUN}-${plateSeq++}`,
      type: "TRUCK",
      totalVolumeM3: 40,
      maxWeightKg: 10000,
    },
  });
  return v.id;
}

/** Listing departing in `dayOffset` days, 6 h trip, via the service (calendar rules apply). */
async function makeListing(vehicleId: string, dayOffset: number, from: City = "İstanbul", to: City = "Ankara") {
  const departureAt = new Date(Date.now() + dayOffset * D);
  return createListing(carrier, {
    vehicleId,
    originCity: from,
    destinationCity: to,
    stops: [],
    departureAt,
    arrivalAt: new Date(departureAt.getTime() + 6 * H),
    emptyVolumeM3: 10,
    emptyWeightKg: 2000,
    priceType: "PER_M3",
    price: 400,
    acceptedCargoTypes: [],
  });
}

const request = (listingId: string, volumeM3 = 2, weightKg = 200) =>
  createBooking(shipper, { listingId, volumeM3, weightKg, cargoType: "PALLET", isFragile: false });

const block = (vehicleId: string, fromDays: number, toDays: number) =>
  createVehicleBlock(carrier, vehicleId, {
    startAt: new Date(Date.now() + fromDays * D),
    endAt: new Date(Date.now() + toDays * D),
    reason: "RENTED",
  });

beforeAll(async () => {
  carrier = await makeUser("CARRIER", 1);
  shipper = await makeUser("SHIPPER", 1);
});

afterAll(async () => {
  await prisma.capacityListing.deleteMany({ where: { carrierId: { in: createdUserIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  await prisma.$disconnect();
});

describe("vehicle blocks", () => {
  it("rejects a block that overlaps a listing with an approved booking (and changes nothing)", async () => {
    const vehicleId = await makeVehicle();
    const listing = await makeListing(vehicleId, 2);
    const booking = await request(listing.id);
    await approveBooking(carrier, booking.id);

    await expect(block(vehicleId, 1, 3)).rejects.toMatchObject({
      code: "VEHICLE_BLOCK_CONFLICT",
      message: expect.stringContaining("İstanbul → Ankara"),
    });

    expect(await prisma.vehicleBlock.count({ where: { vehicleId } })).toBe(0);
    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.status).toBe("ACTIVE");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe("APPROVED");
  });

  it("makes an overlapping ACTIVE listing INACTIVE and rejects its pending request", async () => {
    const vehicleId = await makeVehicle();
    const overlapped = await makeListing(vehicleId, 2);
    const untouched = await makeListing(vehicleId, 6, "Ankara", "İstanbul");
    const pending = await request(overlapped.id);

    const result = await block(vehicleId, 1, 3);
    expect(result.affectedListingIds).toEqual([overlapped.id]);
    expect(result.rejectedBookingCount).toBe(1);

    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: overlapped.id } });
    expect(fresh.status).toBe("INACTIVE");
    expect(fresh.inactiveReason).toBe("RENTED");
    expect(fresh.inactiveUntil?.toISOString()).toBe(result.block!.endAt);
    expect((await prisma.capacityListing.findUniqueOrThrow({ where: { id: untouched.id } })).status).toBe("ACTIVE");

    const rejected = await prisma.booking.findUniqueOrThrow({ where: { id: pending.id } });
    expect(rejected.status).toBe("REJECTED");
    expect(rejected.rejectionReason).toBe(VEHICLE_UNAVAILABLE_REASON);
    expect(
      await prisma.notification.count({
        where: { userId: shipper.id, type: "BOOKING_REJECTED", message: { contains: "kullanılamıyor" } },
      }),
    ).toBeGreaterThanOrEqual(1);

    // INACTIVE listings are hidden from search and cannot be booked.
    const results = await searchListings({ from: "İstanbul", to: "Ankara" });
    expect(results.some((r) => r.listing.id === overlapped.id)).toBe(false);
    await expect(request(overlapped.id)).rejects.toMatchObject({ code: "LISTING_NOT_BOOKABLE" });
  });

  it("deleting the block makes the listing ACTIVE again", async () => {
    const vehicleId = await makeVehicle();
    const listing = await makeListing(vehicleId, 2);
    const { block: created } = await block(vehicleId, 1, 3);

    const result = await deleteVehicleBlock(carrier, vehicleId, created!.id);
    expect(result.affectedListingIds).toEqual([listing.id]);

    const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
    expect(fresh.status).toBe("ACTIVE");
    expect(fresh.inactiveUntil).toBeNull();
    expect(fresh.inactiveReason).toBeNull();
    expect(await prisma.vehicleBlock.count({ where: { vehicleId } })).toBe(0);
    // Bookable again
    await expect(request(listing.id)).resolves.toMatchObject({ status: "PENDING" });
  });

  it("ending a running block early re-activates future listings", async () => {
    const vehicleId = await makeVehicle();
    const listing = await makeListing(vehicleId, 2);
    const { block: running } = await block(vehicleId, -1, 3); // already started

    const result = await endVehicleBlockNow(carrier, vehicleId, running!.id);
    expect(result.block).not.toBeNull();
    expect(new Date(result.block!.endAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect((await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("ACTIVE");
  });

  it("a new listing cannot overlap a block or another open listing of the same vehicle", async () => {
    const vehicleId = await makeVehicle();
    await block(vehicleId, 4, 5);
    await expect(makeListing(vehicleId, 4.5)).rejects.toMatchObject({ code: "VEHICLE_SCHEDULE_CONFLICT" });

    await makeListing(vehicleId, 2);
    await expect(makeListing(vehicleId, 2 + 1 / 24, "İzmir", "Bursa")).rejects.toMatchObject({
      code: "VEHICLE_SCHEDULE_CONFLICT",
    });
    // Back-to-back is fine: departs exactly 6 h later, when the first one arrives.
    await expect(makeListing(vehicleId, 2 + 6 / 24, "Ankara", "Konya")).resolves.toMatchObject({ status: "ACTIVE" });
  });

  it("other carriers cannot place blocks on someone else's vehicle (404)", async () => {
    const vehicleId = await makeVehicle();
    const other = await makeUser("CARRIER", 2);
    await expect(
      createVehicleBlock(other, vehicleId, {
        startAt: new Date(Date.now() + D),
        endAt: new Date(Date.now() + 2 * D),
        reason: "OTHER",
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("approval racing a block: never both an approved booking AND an INACTIVE listing", async () => {
    for (let round = 0; round < 5; round++) {
      const vehicleId = await makeVehicle();
      const listing = await makeListing(vehicleId, 2);
      const booking = await request(listing.id);

      const [approval, blocking] = await Promise.allSettled([
        approveBooking(carrier, booking.id),
        block(vehicleId, 1, 3),
      ]);

      const fresh = await prisma.capacityListing.findUniqueOrThrow({ where: { id: listing.id } });
      const b = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      // Exactly one side wins, and the DB state matches the winner.
      expect([approval.status, blocking.status].filter((s) => s === "fulfilled")).toHaveLength(1);
      if (approval.status === "fulfilled") {
        expect(b.status).toBe("APPROVED");
        expect(fresh.status).toBe("ACTIVE");
        expect(await prisma.vehicleBlock.count({ where: { vehicleId } })).toBe(0);
      } else {
        expect(b.status).toBe("REJECTED");
        expect(fresh.status).toBe("INACTIVE");
      }
    }
  });
});
