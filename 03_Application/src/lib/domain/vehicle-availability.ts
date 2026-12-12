import { formatDateTime } from "../format";
import { resolveStatusAfterCapacityChange } from "./capacity";
import { DomainError } from "./errors";
import { isOpenListingStatus } from "./listing";
import { blockRange, containsInstant, listingRange, rangesOverlap } from "./time-range";
import type { Capacity, ListingStatus, VehicleBlockReason } from "./types";

/**
 * Vehicle calendar rules:
 * - A vehicle block ("müsait değil" kaydı) may not overlap a listing that has
 *   committed cargo (approved / loaded / in transit bookings).
 * - Open listings (ACTIVE/FULL) overlapping a new block become INACTIVE.
 * - A vehicle cannot be in two places at once: open listings of the same
 *   vehicle may not overlap each other, nor any block.
 * All ranges are half-open, see ./time-range.
 */

export const MAX_BLOCK_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

export const BLOCK_REASON_LABELS: Readonly<Record<VehicleBlockReason, string>> = {
  RENTED: "Kiralandı",
  MAINTENANCE: "Bakımda",
  OTHER: "Diğer",
};

export interface VehicleBlockLike {
  id?: string;
  startAt: Date;
  endAt: Date;
  reason: VehicleBlockReason;
}

export interface VehicleListingLike {
  id: string;
  status: ListingStatus;
  originCity: string;
  destinationCity: string;
  departureAt: Date;
  arrivalAt: Date;
  /** Bookings in APPROVED / LOADED / IN_TRANSIT */
  committedBookingCount: number;
}

const route = (l: Pick<VehicleListingLike, "originCity" | "destinationCity">) =>
  `${l.originCity} → ${l.destinationCity}`;

// ---------------------------------------------------------------------------
// Anlık araç durumu
// ---------------------------------------------------------------------------

export type VehicleStatus =
  | { kind: "AVAILABLE" }
  | { kind: "ON_TRIP"; until: Date; listingId: string }
  | { kind: "UNAVAILABLE"; until: Date; reason: VehicleBlockReason };

/**
 * - ON_TRIP ("Seferde"): an ACTIVE/FULL listing has departed but not yet
 *   arrived (departureAt <= now < arrivalAt) and carries committed cargo.
 * - UNAVAILABLE ("Kullanım dışı"): a block covers now (startAt <= now < endAt).
 * - otherwise AVAILABLE ("Müsait").
 */
export function resolveVehicleStatus(
  vehicle: { listings: ReadonlyArray<VehicleListingLike>; blocks: ReadonlyArray<VehicleBlockLike> },
  now: Date,
): VehicleStatus {
  const trips = vehicle.listings
    .filter(
      (l) =>
        (l.status === "ACTIVE" || l.status === "FULL") &&
        l.committedBookingCount > 0 &&
        containsInstant(listingRange(l), now),
    )
    .sort((a, b) => b.arrivalAt.getTime() - a.arrivalAt.getTime());
  if (trips.length > 0) return { kind: "ON_TRIP", until: trips[0].arrivalAt, listingId: trips[0].id };

  const block = latestEnding(vehicle.blocks.filter((b) => containsInstant(blockRange(b), now)));
  if (block) return { kind: "UNAVAILABLE", until: block.endAt, reason: block.reason };

  return { kind: "AVAILABLE" };
}

function latestEnding<T extends VehicleBlockLike>(blocks: ReadonlyArray<T>): T | undefined {
  return [...blocks].sort((a, b) => b.endAt.getTime() - a.endAt.getTime())[0];
}

// ---------------------------------------------------------------------------
// Block oluşturma
// ---------------------------------------------------------------------------

export function assertValidBlockRange(range: { startAt: Date; endAt: Date }, now: Date): void {
  const { startAt, endAt } = range;
  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    throw new DomainError("INVALID_TIME_RANGE", "Geçerli bir başlangıç ve bitiş tarihi girin.");
  }
  if (endAt.getTime() <= startAt.getTime()) {
    throw new DomainError("INVALID_TIME_RANGE", "Bitiş tarihi başlangıçtan sonra olmalıdır.");
  }
  if (endAt.getTime() <= now.getTime()) {
    throw new DomainError("INVALID_TIME_RANGE", "Bitiş tarihi gelecekte olmalıdır.");
  }
  if (endAt.getTime() - startAt.getTime() > MAX_BLOCK_DAYS * DAY_MS) {
    throw new DomainError("INVALID_TIME_RANGE", `Kullanım dışı kaydı en fazla ${MAX_BLOCK_DAYS} gün olabilir.`);
  }
}

export interface ListingInactivation {
  listingId: string;
  inactiveUntil: Date;
  inactiveReason: VehicleBlockReason;
}

export interface BlockCreationPlan {
  /** Open listings overlapping the block (or the vehicle's other blocks) that must be INACTIVE */
  inactivate: ListingInactivation[];
}

/**
 * Validates a new block against the vehicle's calendar and returns which
 * listings must become INACTIVE.
 * Throws VEHICLE_BLOCK_CONFLICT when the block overlaps another block or a
 * listing with committed cargo (the message names the listing).
 */
export function planBlockCreation(
  block: VehicleBlockLike,
  vehicle: { listings: ReadonlyArray<VehicleListingLike>; blocks: ReadonlyArray<VehicleBlockLike> },
  now: Date,
): BlockCreationPlan {
  assertValidBlockRange(block, now);
  const range = blockRange(block);

  const clashingBlock = vehicle.blocks.find((b) => rangesOverlap(blockRange(b), range));
  if (clashingBlock) {
    throw new DomainError(
      "VEHICLE_BLOCK_CONFLICT",
      `Bu araç için bu tarihlerle çakışan bir kullanım dışı kaydı zaten var (${formatDateTime(clashingBlock.startAt)} – ${formatDateTime(clashingBlock.endAt)}).`,
      { blockId: clashingBlock.id },
    );
  }

  const overlapping = vehicle.listings.filter(
    (l) => isOpenListingStatus(l.status) && rangesOverlap(listingRange(l), range),
  );

  const committed = overlapping.find((l) => l.committedBookingCount > 0);
  if (committed) {
    throw new DomainError(
      "VEHICLE_BLOCK_CONFLICT",
      `Bu tarihlerde aracın onaylı yükü olan bir ilanı var: ${route(committed)} (${formatDateTime(committed.departureAt)}). Taahhüt edilmiş yük bırakılamaz.`,
      { listingId: committed.id },
    );
  }

  const allBlocks = [...vehicle.blocks, block];
  return {
    inactivate: overlapping.map((l) => {
      const state = resolveListingBlockState(l, allBlocks)!; // overlaps `block` at least
      return { listingId: l.id, ...state };
    }),
  };
}

/**
 * If the listing's trip window overlaps any block, the listing is unavailable
 * until the latest-ending such block.
 */
export function resolveListingBlockState(
  listing: { departureAt: Date; arrivalAt: Date },
  blocks: ReadonlyArray<VehicleBlockLike>,
): { inactiveUntil: Date; inactiveReason: VehicleBlockReason } | null {
  const range = listingRange(listing);
  const block = latestEnding(blocks.filter((b) => rangesOverlap(blockRange(b), range)));
  return block ? { inactiveUntil: block.endAt, inactiveReason: block.reason } : null;
}

// ---------------------------------------------------------------------------
// Block erken bitirme / silme → ilanların geri açılması
// ---------------------------------------------------------------------------

export type EarlyEndResult = { kind: "TRUNCATE"; endAt: Date } | { kind: "DELETE" };

/**
 * "Erken bitir": the block's end is pulled back to now.
 * - Already ended (now >= endAt) → BLOCK_ALREADY_ENDED
 * - Not started yet (now <= startAt) → nothing remains of it: DELETE
 * - Running (startAt < now < endAt) → TRUNCATE to endAt = now
 */
export function resolveEarlyEnd(block: { startAt: Date; endAt: Date }, now: Date): EarlyEndResult {
  if (now.getTime() >= block.endAt.getTime()) {
    throw new DomainError("BLOCK_ALREADY_ENDED", "Bu kullanım dışı kaydı zaten sona ermiş.");
  }
  if (now.getTime() <= block.startAt.getTime()) return { kind: "DELETE" };
  return { kind: "TRUNCATE", endAt: now };
}

export interface RestorableListing {
  id: string;
  status: ListingStatus;
  departureAt: Date;
  arrivalAt: Date;
  inactiveUntil: Date | null;
  inactiveReason: VehicleBlockReason | null;
  remaining: Capacity;
}

export interface ListingAvailabilityUpdate {
  listingId: string;
  status: ListingStatus;
  inactiveUntil: Date | null;
  inactiveReason: VehicleBlockReason | null;
}

/**
 * After a block was shortened or removed, re-evaluates the vehicle's INACTIVE
 * listings against the remaining blocks:
 * - still overlapping a block → stays INACTIVE (until / reason refreshed)
 * - free again and departure still in the future → ACTIVE (FULL if the
 *   remaining capacity is effectively exhausted)
 * - free again but already departed → left untouched (expired)
 * Only listings whose state actually changes are returned.
 */
export function planListingRestoration(
  listings: ReadonlyArray<RestorableListing>,
  remainingBlocks: ReadonlyArray<VehicleBlockLike>,
  now: Date,
): ListingAvailabilityUpdate[] {
  const updates: ListingAvailabilityUpdate[] = [];
  for (const l of listings) {
    if (l.status !== "INACTIVE") continue;
    const state = resolveListingBlockState(l, remainingBlocks);
    if (state) {
      const changed =
        l.inactiveUntil?.getTime() !== state.inactiveUntil.getTime() || l.inactiveReason !== state.inactiveReason;
      if (changed) updates.push({ listingId: l.id, status: "INACTIVE", ...state });
      continue;
    }
    if (l.departureAt.getTime() <= now.getTime()) continue;
    updates.push({
      listingId: l.id,
      status: resolveStatusAfterCapacityChange("ACTIVE", l.remaining),
      inactiveUntil: null,
      inactiveReason: null,
    });
  }
  return updates;
}

// ---------------------------------------------------------------------------
// Yeni ilan: aynı araç aynı anda iki yerde olamaz
// ---------------------------------------------------------------------------

/**
 * A new listing's [departureAt, arrivalAt) must not overlap another open
 * (ACTIVE/FULL/INACTIVE) listing of the same vehicle, nor any of its blocks.
 */
export function assertVehicleScheduleFree(
  window: { departureAt: Date; arrivalAt: Date },
  vehicle: { listings: ReadonlyArray<VehicleListingLike>; blocks: ReadonlyArray<VehicleBlockLike> },
): void {
  const range = listingRange(window);

  const block = vehicle.blocks.find((b) => rangesOverlap(blockRange(b), range));
  if (block) {
    throw new DomainError(
      "VEHICLE_SCHEDULE_CONFLICT",
      `Araç bu tarihlerde kullanım dışı (${BLOCK_REASON_LABELS[block.reason]}: ${formatDateTime(block.startAt)} – ${formatDateTime(block.endAt)}).`,
      { blockId: block.id },
    );
  }

  const listing = vehicle.listings.find((l) => isOpenListingStatus(l.status) && rangesOverlap(listingRange(l), range));
  if (listing) {
    throw new DomainError(
      "VEHICLE_SCHEDULE_CONFLICT",
      `Bu araç aynı tarihlerde başka bir ilanda: ${route(listing)} (${formatDateTime(listing.departureAt)} – ${formatDateTime(listing.arrivalAt)}).`,
      { listingId: listing.id },
    );
  }
}
