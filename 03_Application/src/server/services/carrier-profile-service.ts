import { prisma } from "@/lib/db";
import { averageOccupancy, isCompletedTrip, listingOccupancy, occupancyPercent } from "@/lib/domain/occupancy";
import { OPEN_LISTING_STATUSES } from "@/lib/domain/listing";
import { uploadUrl } from "@/lib/uploads";
import type { UpdateCarrierProfileInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import {
  carrierSummarySelect,
  displayName,
  num,
  toListingDto,
  toVehicleDto,
  toVehicleStatusDto,
  type ListingDto,
  type VehicleDto,
  type VehicleStatusDto,
} from "../dto";
import { notFound } from "../errors";
import { loadVehicleStatuses } from "./vehicle-service";

/** Booking states that entitle a shipper to see the carrier's contact details. */
const CONTACT_UNLOCKING_STATUSES = ["APPROVED", "LOADED", "IN_TRANSIT", "DELIVERED"] as const;
const MAX_PROFILE_LISTINGS = 20;
const MAX_RECENT_TRIPS = 5;
const MAX_REVIEWS = 30;

export interface CarrierProfileDto {
  id: string;
  displayName: string;
  city: string | null;
  bio: string | null;
  logoUrl: string | null;
  memberSince: string;
  ratingAvg: number;
  ratingCount: number;
  completedTripCount: number;
  /** 0–1; null for a carrier without completed trips */
  averageOccupancy: number | null;
  /** Only for the carrier, admins and shippers with an approved booking with this carrier */
  contact: { phone: string | null; email: string } | null;
  vehicles: (VehicleDto & { status: VehicleStatusDto })[];
  /** Active and upcoming listings (ACTIVE / FULL / INACTIVE), soonest first */
  listings: ListingDto[];
  recentTrips: {
    id: string;
    originCity: string;
    destinationCity: string;
    departureAt: string;
    arrivalAt: string;
    occupancyPercent: number;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    authorName: string;
    route: string;
  }[];
}

export interface OwnCarrierProfileDto {
  id: string;
  name: string;
  companyName: string | null;
  city: string | null;
  bio: string | null;
  logoUrl: string | null;
}

/** "Emre Çelik" → "Emre Ç." (shippers are private persons/customers). */
export function shortenPersonName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toLocaleUpperCase("tr-TR")}.`;
}

async function canSeeContact(carrierId: string, viewer: Actor | null): Promise<boolean> {
  if (!viewer) return false;
  if (viewer.role === "ADMIN" || viewer.id === carrierId) return true;
  if (viewer.role !== "SHIPPER") return false;
  const booking = await prisma.booking.findFirst({
    where: {
      shipperId: viewer.id,
      status: { in: [...CONTACT_UNLOCKING_STATUSES] },
      listing: { carrierId },
    },
    select: { id: true },
  });
  return booking !== null;
}

/** Public carrier profile (`/carriers/[id]`). Returns null for non-carriers and deactivated accounts. */
export async function getCarrierProfile(
  carrierId: string,
  viewer: Actor | null,
  now = new Date(),
): Promise<CarrierProfileDto | null> {
  const carrier = await prisma.user.findUnique({ where: { id: carrierId } });
  if (!carrier || carrier.role !== "CARRIER" || !carrier.isActive) return null;

  const vehicles = await prisma.vehicle.findMany({
    where: { carrierId },
    include: { photos: true },
    orderBy: { createdAt: "asc" },
  });
  const statuses = await loadVehicleStatuses(
    prisma,
    vehicles.map((v) => v.id),
    now,
  );

  const listings = await prisma.capacityListing.findMany({
    where: { carrierId, status: { in: [...OPEN_LISTING_STATUSES] }, arrivalAt: { gt: now } },
    include: {
      carrier: { select: carrierSummarySelect },
      vehicle: { select: { id: true, plate: true, type: true, lengthCm: true, widthCm: true, heightCm: true } },
    },
    orderBy: { departureAt: "asc" },
    take: MAX_PROFILE_LISTINGS,
  });

  const tripCandidates = await prisma.capacityListing.findMany({
    where: {
      carrierId,
      OR: [{ status: "COMPLETED" }, { status: { in: ["ACTIVE", "FULL"] }, arrivalAt: { lte: now } }],
    },
    select: {
      id: true,
      status: true,
      originCity: true,
      destinationCity: true,
      departureAt: true,
      arrivalAt: true,
      emptyVolumeM3: true,
      emptyWeightKg: true,
      remainingVolumeM3: true,
      remainingWeightKg: true,
      _count: { select: { bookings: { where: { status: "DELIVERED" } } } },
    },
    orderBy: { arrivalAt: "desc" },
  });
  const trips = tripCandidates
    .filter((t) => isCompletedTrip({ ...t, deliveredBookingCount: t._count.bookings }, now))
    .map((t) => ({
      ...t,
      occupancy: listingOccupancy(
        { volumeM3: num(t.emptyVolumeM3), weightKg: t.emptyWeightKg },
        { volumeM3: num(t.remainingVolumeM3), weightKg: t.remainingWeightKg },
      ),
    }));

  const reviews = await prisma.review.findMany({
    where: { targetId: carrierId },
    include: {
      author: { select: { name: true } },
      booking: { select: { listing: { select: { originCity: true, destinationCity: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: MAX_REVIEWS,
  });

  return {
    id: carrier.id,
    displayName: displayName(carrier),
    city: carrier.city,
    bio: carrier.bio,
    logoUrl: carrier.logoKey ? uploadUrl(carrier.logoKey) : null,
    memberSince: carrier.createdAt.toISOString(),
    ratingAvg: carrier.ratingAvg,
    ratingCount: carrier.ratingCount,
    completedTripCount: trips.length,
    averageOccupancy: averageOccupancy(trips.map((t) => t.occupancy)),
    contact: (await canSeeContact(carrierId, viewer)) ? { phone: carrier.phone, email: carrier.email } : null,
    vehicles: vehicles.map((v) => ({
      ...toVehicleDto(v),
      status: toVehicleStatusDto(statuses.get(v.id) ?? { kind: "AVAILABLE" }),
    })),
    listings: listings.map(toListingDto),
    recentTrips: trips.slice(0, MAX_RECENT_TRIPS).map((t) => ({
      id: t.id,
      originCity: t.originCity,
      destinationCity: t.destinationCity,
      departureAt: t.departureAt.toISOString(),
      arrivalAt: t.arrivalAt.toISOString(),
      occupancyPercent: occupancyPercent(t.occupancy),
    })),
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      authorName: shortenPersonName(r.author.name),
      route: `${r.booking.listing.originCity} → ${r.booking.listing.destinationCity}`,
    })),
  };
}

export async function getOwnCarrierProfile(actor: Actor): Promise<OwnCarrierProfileDto> {
  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user || user.role !== "CARRIER") throw notFound("Profil bulunamadı.");
  return {
    id: user.id,
    name: user.name,
    companyName: user.companyName,
    city: user.city,
    bio: user.bio,
    logoUrl: user.logoKey ? uploadUrl(user.logoKey) : null,
  };
}

export async function updateCarrierProfile(
  actor: Actor,
  input: UpdateCarrierProfileInput,
): Promise<OwnCarrierProfileDto> {
  if (actor.role !== "CARRIER") throw notFound("Profil bulunamadı.");
  await prisma.user.update({
    where: { id: actor.id },
    data: { name: input.name, companyName: input.companyName, city: input.city, bio: input.bio },
  });
  return getOwnCarrierProfile(actor);
}

/** Lightweight lookup for page metadata. */
export async function getCarrierDisplayName(carrierId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: carrierId },
    select: { name: true, companyName: true, role: true, isActive: true },
  });
  return user && user.role === "CARRIER" && user.isActive ? displayName(user) : null;
}
