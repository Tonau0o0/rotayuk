import type { Booking, CapacityListing, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  assertTransition,
  capacityEffect,
  type BookingActor,
  type TripProgressStatus,
} from "@/lib/domain/booking-status";
import {
  assertCapacityFits,
  checkCapacity,
  deductCapacity,
  releaseCapacity,
  resolveStatusAfterCapacityChange,
} from "@/lib/domain/capacity";
import { assertCargoFitsInBox } from "@/lib/domain/dimensions";
import { assertCargoTypeAccepted, assertListingBookable } from "@/lib/domain/listing";
import type { BookingStatus, Capacity } from "@/lib/domain/types";
import type { CreateBookingInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { carrierSummarySelect, num, toBookingDto, type BookingDto } from "../dto";
import { conflict, forbidden, notFound } from "../errors";
import { TX_OPTIONS, type Tx } from "./db-types";
import { lockBooking, lockListing } from "./locks";
import { notify, type NotifyInput } from "./notification-service";

const STATUS_MESSAGES: Record<TripProgressStatus, string> = {
  LOADED: "yüklendi",
  IN_TRANSIT: "yola çıktı",
  DELIVERED: "teslim edildi",
};

const bookingInclude = {
  listing: {
    include: {
      carrier: { select: carrierSummarySelect },
      vehicle: { select: { id: true, plate: true, type: true, lengthCm: true, widthCm: true, heightCm: true } },
    },
  },
  shipper: { select: { id: true, name: true, phone: true, email: true } },
  reviews: { select: { authorId: true } },
} satisfies Prisma.BookingInclude;

function cargoOf(b: Pick<Booking, "volumeM3" | "weightKg">): Capacity {
  return { volumeM3: num(b.volumeM3), weightKg: b.weightKg };
}

function remainingOf(l: Pick<CapacityListing, "remainingVolumeM3" | "remainingWeightKg">): Capacity {
  return { volumeM3: num(l.remainingVolumeM3), weightKg: l.remainingWeightKg };
}

function routeLabel(l: Pick<CapacityListing, "originCity" | "destinationCity">): string {
  return `${l.originCity} → ${l.destinationCity}`;
}

/**
 * Maps the authenticated user to their role *relative to this booking*.
 * Non-parties get 404 (no information leak about other users' bookings).
 */
function resolveBookingActor(actor: Actor, booking: Booking & { listing: CapacityListing }): BookingActor {
  if (actor.role === "ADMIN") return "ADMIN";
  if (actor.role === "CARRIER" && booking.listing.carrierId === actor.id) return "CARRIER";
  if (actor.role === "SHIPPER" && booking.shipperId === actor.id) return "SHIPPER";
  throw notFound("Rezervasyon bulunamadı.");
}

/**
 * Locks the booking's listing and then the booking itself (fixed lock order),
 * and returns fresh, committed state read *after* the locks were acquired.
 */
async function loadLockedBooking(tx: Tx, bookingId: string) {
  const ref = await tx.booking.findUnique({ where: { id: bookingId }, select: { listingId: true } });
  if (!ref) throw notFound("Rezervasyon bulunamadı.");
  await lockListing(tx, ref.listingId);
  await lockBooking(tx, bookingId);
  return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { listing: true } });
}

async function loadDto(tx: Tx, bookingId: string, viewerId: string): Promise<BookingDto> {
  const fresh = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: bookingInclude });
  return toBookingDto(fresh, viewerId);
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * Shipper sends a booking request. Pending requests do NOT reserve capacity;
 * the capacity check here is only an early, user-friendly rejection.
 */
export async function createBooking(actor: Actor, input: CreateBookingInput, now = new Date()): Promise<BookingDto> {
  if (actor.role !== "SHIPPER") throw forbidden("Sadece yük sahipleri rezervasyon talebi gönderebilir.");

  return prisma.$transaction(async (tx) => {
    const listing = await tx.capacityListing.findUnique({
      where: { id: input.listingId },
      include: { vehicle: { select: { lengthCm: true, widthCm: true, heightCm: true } } },
    });
    if (!listing) throw notFound("İlan bulunamadı.");

    assertListingBookable(listing, now);
    assertCargoTypeAccepted(listing.acceptedCargoTypes, input.cargoType);
    assertCargoFitsInBox(input, listing.vehicle);
    assertCapacityFits(remainingOf(listing), { volumeM3: input.volumeM3, weightKg: input.weightKg });

    const booking = await tx.booking.create({
      data: {
        listingId: listing.id,
        shipperId: actor.id,
        volumeM3: input.volumeM3,
        weightKg: input.weightKg,
        cargoType: input.cargoType,
        isFragile: input.isFragile,
        lengthCm: input.lengthCm ?? null,
        widthCm: input.widthCm ?? null,
        heightCm: input.heightCm ?? null,
        description: input.description ?? null,
        offeredPrice: input.offeredPrice ?? null,
      },
    });

    await notify(tx, {
      userId: listing.carrierId,
      type: "BOOKING_REQUESTED",
      message: `${routeLabel(listing)} ilanınıza yeni rezervasyon talebi: ${input.volumeM3} m³ / ${input.weightKg} kg.`,
      link: "/carrier/bookings",
    });

    return loadDto(tx, booking.id, actor.id);
  }, TX_OPTIONS);
}

/**
 * Carrier approves a request. Runs in ONE transaction holding row locks on the
 * listing and the booking, so concurrent approvals are serialized and can never
 * overbook. The capacity update is additionally guarded by a conditional
 * UPDATE and by DB CHECK constraints (remaining >= 0).
 */
export async function approveBooking(actor: Actor, bookingId: string, now = new Date()): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const booking = await loadLockedBooking(tx, bookingId);
    const { listing } = booking;
    const role = resolveBookingActor(actor, booking);

    assertTransition(role, booking.status, "APPROVED");
    assertListingBookable(listing, now);

    const requested = cargoOf(booking);
    const newRemaining = deductCapacity(remainingOf(listing), requested); // throws INSUFFICIENT_CAPACITY
    const newListingStatus = resolveStatusAfterCapacityChange(listing.status, newRemaining);

    const guarded = await tx.capacityListing.updateMany({
      where: {
        id: listing.id,
        status: "ACTIVE",
        remainingVolumeM3: { gte: requested.volumeM3 },
        remainingWeightKg: { gte: requested.weightKg },
      },
      data: {
        remainingVolumeM3: newRemaining.volumeM3,
        remainingWeightKg: newRemaining.weightKg,
        status: newListingStatus,
      },
    });
    if (guarded.count !== 1) throw conflict("Kapasite eşzamanlı olarak değişti, lütfen tekrar deneyin.");

    await tx.booking.update({ where: { id: booking.id }, data: { status: "APPROVED" } });

    const notifications: NotifyInput[] = [
      {
        userId: booking.shipperId,
        type: "BOOKING_APPROVED",
        message: `${routeLabel(listing)} rezervasyonunuz onaylandı.`,
        link: "/shipper/bookings",
      },
    ];

    // Pending requests that can no longer fit are rejected right away so shippers are not left waiting.
    const pending = await tx.booking.findMany({
      where: { listingId: listing.id, status: "PENDING", id: { not: booking.id } },
      select: { id: true, shipperId: true, volumeM3: true, weightKg: true },
    });
    const noLongerFitting = pending.filter(
      (p) => newListingStatus === "FULL" || !checkCapacity(newRemaining, cargoOf(p)).fits,
    );
    if (noLongerFitting.length > 0) {
      await tx.booking.updateMany({
        where: { id: { in: noLongerFitting.map((p) => p.id) }, status: "PENDING" },
        data: { status: "REJECTED", rejectionReason: "İlanın kalan kapasitesi yetersiz kaldı." },
      });
      for (const p of noLongerFitting) {
        notifications.push({
          userId: p.shipperId,
          type: "BOOKING_REJECTED",
          message: `${routeLabel(listing)} talebiniz kapasite dolduğu için reddedildi.`,
          link: "/shipper/bookings",
        });
      }
    }

    if (newListingStatus === "FULL") {
      notifications.push({
        userId: listing.carrierId,
        type: "LISTING_FULL",
        message: `${routeLabel(listing)} ilanınızın kapasitesi doldu.`,
        link: "/carrier/listings",
      });
    }

    await notify(tx, notifications);
    return loadDto(tx, booking.id, actor.id);
  }, TX_OPTIONS);
}

export async function rejectBooking(actor: Actor, bookingId: string, reason?: string): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const booking = await loadLockedBooking(tx, bookingId);
    const role = resolveBookingActor(actor, booking);
    assertTransition(role, booking.status, "REJECTED");

    await tx.booking.update({
      where: { id: booking.id },
      data: { status: "REJECTED", rejectionReason: reason ?? null },
    });
    await notify(tx, {
      userId: booking.shipperId,
      type: "BOOKING_REJECTED",
      message: `${routeLabel(booking.listing)} rezervasyon talebiniz reddedildi${reason ? `: ${reason}` : "."}`,
      link: "/shipper/bookings",
    });
    return loadDto(tx, booking.id, actor.id);
  }, TX_OPTIONS);
}

/**
 * Cancels a booking (shipper: own PENDING/APPROVED; carrier: APPROVED on own
 * listing; admin). Cancelling an APPROVED booking gives the capacity back and
 * may re-open a FULL listing.
 */
export async function cancelBooking(actor: Actor, bookingId: string): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const booking = await loadLockedBooking(tx, bookingId);
    const { listing } = booking;
    const role = resolveBookingActor(actor, booking);
    assertTransition(role, booking.status, "CANCELLED");

    if (capacityEffect(booking.status, "CANCELLED") === "RELEASE") {
      const restored = releaseCapacity(remainingOf(listing), cargoOf(booking), {
        volumeM3: num(listing.emptyVolumeM3),
        weightKg: listing.emptyWeightKg,
      });
      await tx.capacityListing.update({
        where: { id: listing.id },
        data: {
          remainingVolumeM3: restored.volumeM3,
          remainingWeightKg: restored.weightKg,
          status: resolveStatusAfterCapacityChange(listing.status, restored),
        },
      });
    }

    await tx.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED" } });

    // Notify every party except the one who cancelled.
    const by = { SHIPPER: "yük sahibi", CARRIER: "taşıyıcı", ADMIN: "yönetici", SYSTEM: "sistem" }[role];
    const message = `${routeLabel(listing)} rezervasyonu ${by} tarafından iptal edildi.`;
    const notifications: NotifyInput[] = [];
    if (role !== "SHIPPER") {
      notifications.push({ userId: booking.shipperId, type: "BOOKING_CANCELLED", message, link: "/shipper/bookings" });
    }
    if (role !== "CARRIER") {
      notifications.push({ userId: listing.carrierId, type: "BOOKING_CANCELLED", message, link: "/carrier/bookings" });
    }
    await notify(tx, notifications);
    return loadDto(tx, booking.id, actor.id);
  }, TX_OPTIONS);
}

/** Carrier advances the trip: APPROVED → LOADED → IN_TRANSIT → DELIVERED. */
export async function updateBookingStatus(
  actor: Actor,
  bookingId: string,
  status: TripProgressStatus,
): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const booking = await loadLockedBooking(tx, bookingId);
    const role = resolveBookingActor(actor, booking);
    assertTransition(role, booking.status, status);

    await tx.booking.update({ where: { id: booking.id }, data: { status } });
    await notify(tx, {
      userId: booking.shipperId,
      type: "BOOKING_STATUS_CHANGED",
      message: `${routeLabel(booking.listing)} yükünüz ${STATUS_MESSAGES[status]}.`,
      link: "/shipper/bookings",
    });
    return loadDto(tx, booking.id, actor.id);
  }, TX_OPTIONS);
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export interface BookingListFilter {
  listingId?: string;
  status?: BookingStatus;
}

/** Role-scoped listing: carriers see requests on their own listings, shippers their own bookings. */
export async function listBookings(actor: Actor, filter: BookingListFilter = {}): Promise<BookingDto[]> {
  const where: Prisma.BookingWhereInput = {};
  if (actor.role === "SHIPPER") where.shipperId = actor.id;
  if (actor.role === "CARRIER") where.listing = { carrierId: actor.id };
  if (filter.listingId) where.listingId = filter.listingId;
  if (filter.status) where.status = filter.status;

  const rows = await prisma.booking.findMany({
    where,
    include: bookingInclude,
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return rows.map((b) => toBookingDto(b, actor.id));
}
