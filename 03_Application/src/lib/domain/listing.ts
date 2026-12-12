import { DomainError } from "./errors";
import type { Capacity, CargoType, ListingStatus } from "./types";

export interface BookableListing {
  status: ListingStatus;
  departureAt: Date;
}

export type BookabilityResult =
  | { bookable: true }
  | { bookable: false; reason: "NOT_ACTIVE" | "FULL" | "DEPARTED" | "INACTIVE" };

/**
 * A listing accepts new requests / approvals only while ACTIVE and before departure.
 * ("Geçmiş tarihli ilana rezervasyon yapılamaz.")
 */
export function checkListingBookable(listing: BookableListing, now: Date): BookabilityResult {
  if (listing.departureAt.getTime() <= now.getTime()) return { bookable: false, reason: "DEPARTED" };
  if (listing.status === "FULL") return { bookable: false, reason: "FULL" };
  if (listing.status === "INACTIVE") return { bookable: false, reason: "INACTIVE" };
  if (listing.status !== "ACTIVE") return { bookable: false, reason: "NOT_ACTIVE" };
  return { bookable: true };
}

export function assertListingBookable(listing: BookableListing, now: Date): void {
  const result = checkListingBookable(listing, now);
  if (result.bookable) return;
  switch (result.reason) {
    case "DEPARTED":
      throw new DomainError("LISTING_DEPARTED", "Kalkış tarihi geçmiş bir ilana rezervasyon yapılamaz.");
    case "FULL":
      throw new DomainError("LISTING_NOT_BOOKABLE", "Bu ilanın kapasitesi dolmuştur.", { status: listing.status });
    case "INACTIVE":
      throw new DomainError("LISTING_NOT_BOOKABLE", "Araç bu tarihlerde kullanılamıyor.", { status: listing.status });
    case "NOT_ACTIVE":
      throw new DomainError("LISTING_NOT_BOOKABLE", "Bu ilan şu anda rezervasyona açık değil.", {
        status: listing.status,
      });
  }
}

/** An empty accepted list means "every cargo type is accepted". */
export function isCargoTypeAccepted(accepted: ReadonlyArray<CargoType>, cargoType: CargoType): boolean {
  return accepted.length === 0 || accepted.includes(cargoType);
}

export function assertCargoTypeAccepted(accepted: ReadonlyArray<CargoType>, cargoType: CargoType): void {
  if (!isCargoTypeAccepted(accepted, cargoType)) {
    throw new DomainError("CARGO_TYPE_NOT_ACCEPTED", "Bu ilan seçilen yük tipini kabul etmiyor.", {
      accepted,
      cargoType,
    });
  }
}

export interface NewListingInput {
  departureAt: Date;
  arrivalAt: Date;
  empty: Capacity;
}

/** Validates a new listing against time rules and the vehicle's physical capacity. */
export function assertValidNewListing(input: NewListingInput, vehicle: Capacity, now: Date): void {
  if (input.departureAt.getTime() <= now.getTime()) {
    throw new DomainError("LISTING_DEPARTED", "Kalkış tarihi gelecekte olmalıdır.");
  }
  if (input.arrivalAt.getTime() < input.departureAt.getTime()) {
    throw new DomainError("INVALID_CAPACITY", "Varış tarihi kalkış tarihinden önce olamaz.");
  }
  if (input.empty.volumeM3 > vehicle.volumeM3 || input.empty.weightKg > vehicle.weightKg) {
    throw new DomainError("INVALID_CAPACITY", "İlan edilen boş kapasite aracın toplam kapasitesini aşamaz.", {
      empty: input.empty,
      vehicle,
    });
  }
}

export type ManualListingStatus = Extract<ListingStatus, "CANCELLED" | "COMPLETED">;

/**
 * Listings that still occupy their vehicle's calendar: the same vehicle
 * cannot have two of these with overlapping [departureAt, arrivalAt].
 */
export const OPEN_LISTING_STATUSES = ["ACTIVE", "FULL", "INACTIVE"] as const satisfies ReadonlyArray<ListingStatus>;

export function isOpenListingStatus(status: ListingStatus): boolean {
  return (OPEN_LISTING_STATUSES as ReadonlyArray<ListingStatus>).includes(status);
}

/**
 * Manual listing transitions (carrier / admin):
 * - CANCELLED: while ACTIVE/FULL/INACTIVE and no shipment is in progress.
 * - COMPLETED: only while ACTIVE/FULL and after departure time.
 */
export function assertManualListingTransition(
  current: ListingStatus,
  target: ManualListingStatus,
  context: { inProgressBookingCount: number; departureAt: Date; now: Date },
): void {
  const changeable = target === "CANCELLED" ? OPEN_LISTING_STATUSES : (["ACTIVE", "FULL"] as const);
  if (!(changeable as ReadonlyArray<ListingStatus>).includes(current)) {
    throw new DomainError("INVALID_STATUS_TRANSITION", "Bu ilanın durumu artık değiştirilemez.", { current, target });
  }
  if (target === "CANCELLED" && context.inProgressBookingCount > 0) {
    throw new DomainError(
      "LISTING_HAS_ACTIVE_BOOKINGS",
      "Onaylanmış ya da yoldaki rezervasyonu olan ilan iptal edilemez.",
      { inProgressBookingCount: context.inProgressBookingCount },
    );
  }
  if (target === "COMPLETED" && context.departureAt.getTime() > context.now.getTime()) {
    throw new DomainError("INVALID_STATUS_TRANSITION", "Sefer başlamadan ilan tamamlandı olarak işaretlenemez.");
  }
}
