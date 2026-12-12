import type { Capacity, ListingStatus } from "./types";

/**
 * Doluluk oranı: how much of the announced empty capacity has been sold.
 *   fill = 1 - remaining / empty   (per dimension, clamped to [0, 1])
 * Cards show the larger of the two dimensions.
 */
export interface Occupancy {
  volume: number;
  weight: number;
  /** max(volume, weight) */
  max: number;
}

function ratio(empty: number, remaining: number): number {
  if (!(empty > 0)) return 0;
  return Math.min(1, Math.max(0, 1 - remaining / empty));
}

export function listingOccupancy(empty: Capacity, remaining: Capacity): Occupancy {
  const volume = ratio(empty.volumeM3, remaining.volumeM3);
  const weight = ratio(empty.weightKg, remaining.weightKg);
  return { volume, weight, max: Math.max(volume, weight) };
}

/** 0–100, rounded. */
export function occupancyPercent(o: Pick<Occupancy, "max">): number {
  return Math.round(o.max * 100);
}

export interface TripLike {
  status: ListingStatus;
  arrivalAt: Date;
  deliveredBookingCount: number;
}

/**
 * A trip counts as completed when the carrier closed it (COMPLETED), or when
 * it has arrived and delivered at least one booking (carrier forgot to close it).
 */
export function isCompletedTrip(trip: TripLike, now: Date): boolean {
  if (trip.status === "COMPLETED") return true;
  if (trip.status === "CANCELLED" || trip.status === "INACTIVE") return false;
  return trip.arrivalAt.getTime() <= now.getTime() && trip.deliveredBookingCount > 0;
}

/** Average of the per-trip occupancy (max dimension); null when there are no trips. */
export function averageOccupancy(trips: ReadonlyArray<Pick<Occupancy, "max">>): number | null {
  if (trips.length === 0) return null;
  return trips.reduce((sum, t) => sum + t.max, 0) / trips.length;
}
