import { DomainError } from "./errors";
import type { BookingStatus } from "./types";

/**
 * Who is acting on a booking, relative to that booking:
 * - CARRIER: owner of the listing the booking belongs to
 * - SHIPPER: owner of the booking
 * - ADMIN:   platform admin
 * - SYSTEM:  automatic side effects (e.g. pending requests rejected when a listing is cancelled)
 */
export type BookingActor = "CARRIER" | "SHIPPER" | "ADMIN" | "SYSTEM";

/**
 * Booking lifecycle:
 *
 *   PENDING ──approve──▶ APPROVED ──▶ LOADED ──▶ IN_TRANSIT ──▶ DELIVERED
 *      │                    │
 *      ├──reject──▶ REJECTED │
 *      └──cancel──▶ CANCELLED ◀──cancel──┘
 *
 * Once loaded, a booking can no longer be cancelled.
 */
const TRANSITIONS: Readonly<Record<BookingStatus, ReadonlyArray<BookingStatus>>> = {
  PENDING: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["LOADED", "CANCELLED"],
  LOADED: ["IN_TRANSIT"],
  IN_TRANSIT: ["DELIVERED"],
  REJECTED: [],
  CANCELLED: [],
  DELIVERED: [],
};

type TransitionKey = `${BookingStatus}->${BookingStatus}`;

const ALLOWED_ACTORS: Readonly<Partial<Record<TransitionKey, ReadonlyArray<BookingActor>>>> = {
  "PENDING->APPROVED": ["CARRIER"],
  "PENDING->REJECTED": ["CARRIER", "SYSTEM"],
  "PENDING->CANCELLED": ["SHIPPER", "ADMIN"],
  "APPROVED->CANCELLED": ["SHIPPER", "CARRIER", "ADMIN"],
  "APPROVED->LOADED": ["CARRIER"],
  "LOADED->IN_TRANSIT": ["CARRIER"],
  "IN_TRANSIT->DELIVERED": ["CARRIER"],
};

/** Statuses that hold capacity on the listing. */
export const CAPACITY_HOLDING_STATUSES: ReadonlyArray<BookingStatus> = ["APPROVED", "LOADED", "IN_TRANSIT"];

/** Statuses in which the shipment is still "live" (blocks listing cancellation). */
export const IN_PROGRESS_STATUSES: ReadonlyArray<BookingStatus> = ["APPROVED", "LOADED", "IN_TRANSIT"];

export const TERMINAL_STATUSES: ReadonlyArray<BookingStatus> = ["REJECTED", "CANCELLED", "DELIVERED"];

/** Carrier-driven trip progress statuses (PATCH /api/bookings/:id/status). */
export const TRIP_PROGRESS_STATUSES = ["LOADED", "IN_TRANSIT", "DELIVERED"] as const;
export type TripProgressStatus = (typeof TRIP_PROGRESS_STATUSES)[number];

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function canActorTransition(actor: BookingActor, from: BookingStatus, to: BookingStatus): boolean {
  if (!canTransition(from, to)) return false;
  return ALLOWED_ACTORS[`${from}->${to}`]?.includes(actor) ?? false;
}

export function nextStatuses(from: BookingStatus): ReadonlyArray<BookingStatus> {
  return TRANSITIONS[from];
}

/** Next trip-progress step the carrier can perform, if any. */
export function nextTripStatus(from: BookingStatus): TripProgressStatus | null {
  const next = TRANSITIONS[from].find((s): s is TripProgressStatus =>
    (TRIP_PROGRESS_STATUSES as ReadonlyArray<BookingStatus>).includes(s),
  );
  return next ?? null;
}

/** Validates a transition for the given actor; throws a DomainError otherwise. */
export function assertTransition(actor: BookingActor, from: BookingStatus, to: BookingStatus): void {
  if (!canTransition(from, to)) {
    throw new DomainError(
      "INVALID_STATUS_TRANSITION",
      "Rezervasyonun mevcut durumu bu işleme izin vermiyor. Sayfayı yenileyip tekrar deneyin.",
      { from, to },
    );
  }
  if (!canActorTransition(actor, from, to)) {
    throw new DomainError("TRANSITION_NOT_ALLOWED_FOR_ACTOR", "Bu işlem için yetkiniz yok.", { actor, from, to });
  }
}

export type CapacityEffect = "CONSUME" | "RELEASE" | "NONE";

/**
 * Capacity side effect of a transition.
 * Pending requests never hold capacity; only approval consumes it and only
 * cancelling an approved (not yet loaded) booking releases it.
 */
export function capacityEffect(from: BookingStatus, to: BookingStatus): CapacityEffect {
  if (from === "PENDING" && to === "APPROVED") return "CONSUME";
  if (from === "APPROVED" && to === "CANCELLED") return "RELEASE";
  return "NONE";
}

export function isReviewable(status: BookingStatus): boolean {
  return status === "DELIVERED";
}
