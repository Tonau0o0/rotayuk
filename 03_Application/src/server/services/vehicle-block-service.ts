import { prisma } from "@/lib/db";
import { IN_PROGRESS_STATUSES } from "@/lib/domain/booking-status";
import { OPEN_LISTING_STATUSES } from "@/lib/domain/listing";
import {
  planBlockCreation,
  planListingRestoration,
  resolveEarlyEnd,
  type ListingAvailabilityUpdate,
  type VehicleListingLike,
} from "@/lib/domain/vehicle-availability";
import type { CreateVehicleBlockInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { num, toVehicleBlockDto, type VehicleBlockDto } from "../dto";
import { notFound } from "../errors";
import { TX_OPTIONS, type Tx } from "./db-types";
import { lockOpenVehicleListings, lockVehicle } from "./locks";
import { notify } from "./notification-service";

/**
 * Vehicle blocks ("Kullanım dışı" kayıtları).
 *
 * Every command runs in ONE transaction that locks, in this order:
 *   vehicle row → all open listings of the vehicle (id order) → (bookings via UPDATE)
 * Approvals lock the listing first too, so a booking cannot be approved on a
 * listing while a block is being placed over it, and vice versa.
 */

export const VEHICLE_UNAVAILABLE_REASON = "Araç bu tarihlerde kullanılamıyor.";

export interface BlockCommandResult {
  block: VehicleBlockDto | null;
  /** Listings whose availability changed (INACTIVE ↔ ACTIVE) */
  affectedListingIds: string[];
  rejectedBookingCount: number;
}

/** Locks the vehicle (owner only, else 404) and its open listings; returns the calendar read after the locks. */
async function loadLockedCalendar(tx: Tx, actor: Actor, vehicleId: string) {
  const vehicle = await lockVehicle(tx, vehicleId);
  if (vehicle.carrierId !== actor.id) throw notFound("Araç bulunamadı.");
  await lockOpenVehicleListings(tx, vehicleId);

  // Sequential on purpose: one connection per interactive transaction.
  const listings = await tx.capacityListing.findMany({
    where: { vehicleId, status: { in: [...OPEN_LISTING_STATUSES] } },
    include: { _count: { select: { bookings: { where: { status: { in: [...IN_PROGRESS_STATUSES] } } } } } },
    orderBy: { departureAt: "asc" },
  });
  const blocks = await tx.vehicleBlock.findMany({ where: { vehicleId }, orderBy: { startAt: "asc" } });

  const calendar: VehicleListingLike[] = listings.map((l) => ({
    id: l.id,
    status: l.status,
    originCity: l.originCity,
    destinationCity: l.destinationCity,
    departureAt: l.departureAt,
    arrivalAt: l.arrivalAt,
    committedBookingCount: l._count.bookings,
  }));
  return { listings, calendar, blocks };
}

async function applyAvailabilityUpdates(tx: Tx, updates: ListingAvailabilityUpdate[]): Promise<void> {
  for (const u of updates) {
    await tx.capacityListing.update({
      where: { id: u.listingId },
      data: { status: u.status, inactiveUntil: u.inactiveUntil, inactiveReason: u.inactiveReason },
    });
  }
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export async function listVehicleBlocks(actor: Actor, vehicleId: string): Promise<VehicleBlockDto[]> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { carrierId: true } });
  if (!vehicle || vehicle.carrierId !== actor.id) throw notFound("Araç bulunamadı.");
  const rows = await prisma.vehicleBlock.findMany({ where: { vehicleId }, orderBy: { startAt: "desc" } });
  return rows.map(toVehicleBlockDto);
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * Marks the vehicle unavailable for [startAt, endAt).
 * - Rejected if it overlaps a listing with committed cargo (or another block).
 * - Overlapping ACTIVE/FULL listings become INACTIVE; their pending requests
 *   are auto-rejected and the shippers notified.
 */
export async function createVehicleBlock(
  actor: Actor,
  vehicleId: string,
  input: CreateVehicleBlockInput,
  now = new Date(),
): Promise<BlockCommandResult> {
  return prisma.$transaction(async (tx) => {
    const { listings, calendar, blocks } = await loadLockedCalendar(tx, actor, vehicleId);

    const plan = planBlockCreation(
      { startAt: input.startAt, endAt: input.endAt, reason: input.reason },
      { listings: calendar, blocks },
      now,
    );

    const block = await tx.vehicleBlock.create({
      data: { vehicleId, startAt: input.startAt, endAt: input.endAt, reason: input.reason, note: input.note ?? null },
    });

    await applyAvailabilityUpdates(
      tx,
      plan.inactivate.map((i) => ({ ...i, status: "INACTIVE" as const })),
    );

    const affectedIds = plan.inactivate.map((i) => i.listingId);
    const pending = affectedIds.length
      ? await tx.booking.findMany({
          where: { listingId: { in: affectedIds }, status: "PENDING" },
          select: { id: true, shipperId: true, listingId: true },
        })
      : [];
    if (pending.length > 0) {
      await tx.booking.updateMany({
        where: { id: { in: pending.map((p) => p.id) }, status: "PENDING" },
        data: { status: "REJECTED", rejectionReason: VEHICLE_UNAVAILABLE_REASON },
      });
      const byId = new Map(listings.map((l) => [l.id, l]));
      await notify(
        tx,
        pending.map((p) => {
          const l = byId.get(p.listingId)!;
          return {
            userId: p.shipperId,
            type: "BOOKING_REJECTED" as const,
            message: `${l.originCity} → ${l.destinationCity} rezervasyon talebiniz reddedildi: ${VEHICLE_UNAVAILABLE_REASON}`,
            link: "/shipper/bookings",
          };
        }),
      );
    }

    return { block: toVehicleBlockDto(block), affectedListingIds: affectedIds, rejectedBookingCount: pending.length };
  }, TX_OPTIONS);
}

/** Re-opens INACTIVE listings that no longer overlap any remaining block. */
async function restoreListings(
  tx: Tx,
  listings: Awaited<ReturnType<typeof loadLockedCalendar>>["listings"],
  remainingBlocks: Awaited<ReturnType<typeof loadLockedCalendar>>["blocks"],
  now: Date,
): Promise<string[]> {
  const updates = planListingRestoration(
    listings.map((l) => ({
      id: l.id,
      status: l.status,
      departureAt: l.departureAt,
      arrivalAt: l.arrivalAt,
      inactiveUntil: l.inactiveUntil,
      inactiveReason: l.inactiveReason,
      remaining: { volumeM3: num(l.remainingVolumeM3), weightKg: l.remainingWeightKg },
    })),
    remainingBlocks,
    now,
  );
  await applyAvailabilityUpdates(tx, updates);
  return updates.map((u) => u.listingId);
}

/** "Erken bitir": the block's end is pulled back to now (a block that has not started is removed). */
export async function endVehicleBlockNow(
  actor: Actor,
  vehicleId: string,
  blockId: string,
  now = new Date(),
): Promise<BlockCommandResult> {
  return prisma.$transaction(async (tx) => {
    const { listings, blocks } = await loadLockedCalendar(tx, actor, vehicleId);
    const block = blocks.find((b) => b.id === blockId);
    if (!block) throw notFound("Kullanım dışı kaydı bulunamadı.");

    const result = resolveEarlyEnd(block, now);
    let updated: typeof block | null = null;
    if (result.kind === "DELETE") {
      await tx.vehicleBlock.delete({ where: { id: block.id } });
    } else {
      updated = await tx.vehicleBlock.update({ where: { id: block.id }, data: { endAt: result.endAt } });
    }

    const remaining = blocks.filter((b) => b.id !== block.id);
    if (updated) remaining.push(updated);
    const affectedListingIds = await restoreListings(tx, listings, remaining, now);
    return { block: updated ? toVehicleBlockDto(updated) : null, affectedListingIds, rejectedBookingCount: 0 };
  }, TX_OPTIONS);
}

export async function deleteVehicleBlock(
  actor: Actor,
  vehicleId: string,
  blockId: string,
  now = new Date(),
): Promise<BlockCommandResult> {
  return prisma.$transaction(async (tx) => {
    const { listings, blocks } = await loadLockedCalendar(tx, actor, vehicleId);
    const block = blocks.find((b) => b.id === blockId);
    if (!block) throw notFound("Kullanım dışı kaydı bulunamadı.");

    await tx.vehicleBlock.delete({ where: { id: block.id } });
    const affectedListingIds = await restoreListings(
      tx,
      listings,
      blocks.filter((b) => b.id !== block.id),
      now,
    );
    return { block: null, affectedListingIds, rejectedBookingCount: 0 };
  }, TX_OPTIONS);
}
