import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { IN_PROGRESS_STATUSES } from "@/lib/domain/booking-status";
import {
  assertManualListingTransition,
  assertValidNewListing,
  isOpenListingStatus,
  OPEN_LISTING_STATUSES,
} from "@/lib/domain/listing";
import { assertVehicleScheduleFree } from "@/lib/domain/vehicle-availability";
import { rankCandidates, type MatchBreakdown, type MatchCriteria } from "@/lib/domain/matching";
import type { CreateListingInput, ListingSearchInput, UpdateListingInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { carrierSummarySelect, num, toListingDto, type ListingDto } from "../dto";
import { conflict, forbidden, notFound } from "../errors";
import { TX_OPTIONS } from "./db-types";
import { lockListing, lockVehicle } from "./locks";
import { notify } from "./notification-service";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Search window around the requested date: 3 days before … 7 days after. */
export const SEARCH_WINDOW = { daysBefore: 3, daysAfter: 7 } as const;
const MAX_SEARCH_CANDIDATES = 200;

const listingInclude = {
  carrier: { select: carrierSummarySelect },
  vehicle: { select: { id: true, plate: true, type: true, lengthCm: true, widthCm: true, heightCm: true } },
} satisfies Prisma.CapacityListingInclude;

/** "YYYY-MM-DD" interpreted as a calendar day in Türkiye (UTC+3, no DST). */
export function parseTurkeyDate(date: string): Date {
  return new Date(`${date}T00:00:00+03:00`);
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * Opens a capacity listing. The vehicle row is locked so that two listings
 * (or a listing and a vehicle block) cannot be placed on the same vehicle's
 * calendar concurrently: a vehicle cannot be in two places at once.
 */
export async function createListing(actor: Actor, input: CreateListingInput, now = new Date()): Promise<ListingDto> {
  return prisma.$transaction(async (tx) => {
    const locked = await lockVehicle(tx, input.vehicleId); // 404 if missing
    if (locked.carrierId !== actor.id) throw notFound("Araç bulunamadı.");
    const vehicle = await tx.vehicle.findUniqueOrThrow({ where: { id: input.vehicleId } });

    assertValidNewListing(
      {
        departureAt: input.departureAt,
        arrivalAt: input.arrivalAt,
        empty: { volumeM3: input.emptyVolumeM3, weightKg: input.emptyWeightKg },
      },
      { volumeM3: num(vehicle.totalVolumeM3), weightKg: vehicle.maxWeightKg },
      now,
    );

    const openListings = await tx.capacityListing.findMany({
      where: { vehicleId: vehicle.id, status: { in: [...OPEN_LISTING_STATUSES] } },
      select: {
        id: true,
        status: true,
        originCity: true,
        destinationCity: true,
        departureAt: true,
        arrivalAt: true,
      },
    });
    const blocks = await tx.vehicleBlock.findMany({ where: { vehicleId: vehicle.id } });
    assertVehicleScheduleFree(
      { departureAt: input.departureAt, arrivalAt: input.arrivalAt },
      { listings: openListings.map((l) => ({ ...l, committedBookingCount: 0 })), blocks },
    );

    const listing = await tx.capacityListing.create({
      data: {
        vehicleId: vehicle.id,
        carrierId: actor.id,
        originCity: input.originCity,
        destinationCity: input.destinationCity,
        stops: input.stops,
        departureAt: input.departureAt,
        arrivalAt: input.arrivalAt,
        emptyVolumeM3: input.emptyVolumeM3,
        emptyWeightKg: input.emptyWeightKg,
        remainingVolumeM3: input.emptyVolumeM3,
        remainingWeightKg: input.emptyWeightKg,
        priceType: input.priceType,
        price: input.price,
        acceptedCargoTypes: input.acceptedCargoTypes,
        notes: input.notes ?? null,
      },
      include: listingInclude,
    });
    return toListingDto(listing);
  }, TX_OPTIONS);
}

/**
 * Carrier (owner) or admin updates a listing. Status changes run in a
 * row-locked transaction so they cannot race with booking approvals.
 * Pending requests are auto-rejected when the listing is cancelled/completed.
 */
export async function updateListing(
  actor: Actor,
  listingId: string,
  input: UpdateListingInput,
  now = new Date(),
): Promise<ListingDto> {
  return prisma.$transaction(async (tx) => {
    await lockListing(tx, listingId);
    const listing = await tx.capacityListing.findUniqueOrThrow({ where: { id: listingId } });

    const isOwner = actor.role === "CARRIER" && listing.carrierId === actor.id;
    if (!isOwner && actor.role !== "ADMIN") throw notFound("İlan bulunamadı.");
    if (actor.role === "ADMIN" && input.status !== "CANCELLED") {
      throw forbidden("Yönetici yalnızca ilan iptal edebilir.");
    }

    const data: Prisma.CapacityListingUpdateInput = {};

    if (input.price !== undefined || input.notes !== undefined) {
      if (!isOpenListingStatus(listing.status)) {
        throw conflict("Kapanmış bir ilan düzenlenemez.");
      }
      if (input.price !== undefined) data.price = input.price;
      if (input.notes !== undefined) data.notes = input.notes;
    }

    if (input.status) {
      const inProgressBookingCount = await tx.booking.count({
        where: { listingId, status: { in: [...IN_PROGRESS_STATUSES] } },
      });
      assertManualListingTransition(listing.status, input.status, {
        inProgressBookingCount,
        departureAt: listing.departureAt,
        now,
      });
      data.status = input.status;
      data.inactiveUntil = null;
      data.inactiveReason = null;

      const pending = await tx.booking.findMany({
        where: { listingId, status: "PENDING" },
        select: { id: true, shipperId: true },
      });
      if (pending.length > 0) {
        const reason = input.status === "CANCELLED" ? "İlan iptal edildi." : "Sefer tamamlandı.";
        await tx.booking.updateMany({
          where: { id: { in: pending.map((p) => p.id) } },
          data: { status: "REJECTED", rejectionReason: reason },
        });
        await notify(
          tx,
          pending.map((p) => ({
            userId: p.shipperId,
            type: "BOOKING_REJECTED" as const,
            message: `${listing.originCity} → ${listing.destinationCity} rezervasyon talebiniz reddedildi: ${reason}`,
            link: "/shipper/bookings",
          })),
        );
      }
      if (input.status === "CANCELLED" && actor.role === "ADMIN") {
        await notify(tx, {
          userId: listing.carrierId,
          type: "LISTING_CANCELLED",
          message: `${listing.originCity} → ${listing.destinationCity} ilanınız yönetici tarafından iptal edildi.`,
          link: "/carrier/listings",
        });
      }
    }

    const updated = await tx.capacityListing.update({ where: { id: listingId }, data, include: listingInclude });
    return toListingDto(updated);
  }, TX_OPTIONS);
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export async function getListing(listingId: string): Promise<ListingDto | null> {
  const listing = await prisma.capacityListing.findUnique({ where: { id: listingId }, include: listingInclude });
  return listing ? toListingDto(listing) : null;
}

export interface ListingSearchResult {
  listing: ListingDto;
  score: number;
  breakdown: MatchBreakdown;
  estimatedCost: number;
}

/**
 * Public search: hard-filters by route (origin/destination or intermediate stop),
 * date window, minimum remaining capacity and cargo type; then ranks the
 * candidates with the domain match score.
 */
export async function searchListings(query: ListingSearchInput, now = new Date()): Promise<ListingSearchResult[]> {
  const desiredDate = query.date ? parseTurkeyDate(query.date) : undefined;

  // Only ACTIVE: FULL, CANCELLED, COMPLETED and INACTIVE (vehicle blocked) listings never appear in search.
  const and: Prisma.CapacityListingWhereInput[] = [{ status: "ACTIVE" }, { departureAt: { gt: now } }];
  if (desiredDate) {
    and.push({
      departureAt: {
        gte: new Date(desiredDate.getTime() - SEARCH_WINDOW.daysBefore * DAY_MS),
        lt: new Date(desiredDate.getTime() + (SEARCH_WINDOW.daysAfter + 1) * DAY_MS),
      },
    });
  }
  if (query.from) and.push({ OR: [{ originCity: query.from }, { stops: { has: query.from } }] });
  if (query.to) and.push({ OR: [{ destinationCity: query.to }, { stops: { has: query.to } }] });
  if (query.minVolume) and.push({ remainingVolumeM3: { gte: query.minVolume } });
  if (query.minWeight) and.push({ remainingWeightKg: { gte: query.minWeight } });
  if (query.cargoType) {
    and.push({ OR: [{ acceptedCargoTypes: { isEmpty: true } }, { acceptedCargoTypes: { has: query.cargoType } }] });
  }

  const rows = await prisma.capacityListing.findMany({
    where: { AND: and },
    include: listingInclude,
    orderBy: { departureAt: "asc" },
    take: MAX_SEARCH_CANDIDATES,
  });

  const criteria: MatchCriteria = {
    originCity: query.from,
    destinationCity: query.to,
    date: desiredDate,
    volumeM3: query.minVolume,
    weightKg: query.minWeight,
  };

  const candidates = rows.map((row) => ({
    row,
    originCity: row.originCity,
    destinationCity: row.destinationCity,
    stops: row.stops,
    departureAt: row.departureAt,
    remaining: { volumeM3: num(row.remainingVolumeM3), weightKg: row.remainingWeightKg },
    priceType: row.priceType,
    price: num(row.price),
    carrierRatingAvg: row.carrier.ratingAvg,
    carrierRatingCount: row.carrier.ratingCount,
  }));

  const hasRouteCriteria = Boolean(query.from || query.to);
  return (
    rankCandidates(candidates, criteria)
      // Stop-based matches in the wrong direction (e.g. drop before pickup) score 0 on route.
      .filter((r) => !hasRouteCriteria || r.score.breakdown.route > 0)
      .map((r) => ({
        listing: toListingDto(r.candidate.row),
        score: r.score.total,
        breakdown: r.score.breakdown,
        estimatedCost: r.estimatedCost,
      }))
  );
}

export interface CarrierListingDto extends ListingDto {
  bookingCounts: { pending: number; inProgress: number; delivered: number };
  hasDeparted: boolean;
}

export async function listCarrierListings(carrierId: string, now = new Date()): Promise<CarrierListingDto[]> {
  const rows = await prisma.capacityListing.findMany({
    where: { carrierId },
    include: { ...listingInclude, bookings: { select: { status: true } } },
    orderBy: [{ departureAt: "desc" }],
  });
  return rows.map(({ bookings, ...listing }) => ({
    ...toListingDto(listing),
    hasDeparted: listing.departureAt.getTime() <= now.getTime(),
    bookingCounts: {
      pending: bookings.filter((b) => b.status === "PENDING").length,
      inProgress: bookings.filter((b) => IN_PROGRESS_STATUSES.includes(b.status)).length,
      delivered: bookings.filter((b) => b.status === "DELIVERED").length,
    },
  }));
}
