/**
 * Domain-level type definitions.
 *
 * These mirror the Prisma enums structurally (string literal unions) so the
 * domain layer stays free of any persistence/framework dependency and can be
 * imported from both server and client code.
 */

export const ROLES = ["CARRIER", "SHIPPER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const VEHICLE_TYPES = ["TRUCK_TRAILER", "TRUCK", "LIGHT_TRUCK", "PANEL_VAN"] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const PRICE_TYPES = ["PER_M3", "PER_KG", "FIXED"] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export const CARGO_TYPES = [
  "GENERAL",
  "PALLET",
  "PARCEL",
  "FURNITURE",
  "FOOD",
  "TEXTILE",
  "ELECTRONICS",
  "CONSTRUCTION",
] as const;
export type CargoType = (typeof CARGO_TYPES)[number];

export const LISTING_STATUSES = ["ACTIVE", "FULL", "CANCELLED", "COMPLETED", "INACTIVE"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const BOOKING_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "LOADED",
  "IN_TRANSIT",
  "DELIVERED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const VEHICLE_BLOCK_REASONS = ["RENTED", "MAINTENANCE", "OTHER"] as const;
export type VehicleBlockReason = (typeof VEHICLE_BLOCK_REASONS)[number];

/** A two-dimensional capacity: both dimensions must fit for cargo to fit. */
export interface Capacity {
  volumeM3: number;
  weightKg: number;
}
