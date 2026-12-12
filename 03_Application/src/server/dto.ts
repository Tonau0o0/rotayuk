import type {
  Booking,
  CapacityListing,
  Notification,
  Prisma,
  User,
  Vehicle,
  VehicleBlock,
  VehiclePhoto,
} from "@/generated/prisma/client";
import type {
  BookingStatus,
  CargoType,
  ListingStatus,
  PriceType,
  Role,
  VehicleBlockReason,
  VehicleType,
} from "@/lib/domain/types";
import type { VehicleStatus } from "@/lib/domain/vehicle-availability";
import { uploadUrl } from "@/lib/uploads";

/**
 * Plain, JSON-safe DTOs (Decimal → number, Date → ISO string) returned by
 * services to API routes and server components.
 */

export function num(value: Prisma.Decimal | number): number;
export function num(value: Prisma.Decimal | number | null): number | null;
export function num(value: Prisma.Decimal | number | null): number | null {
  if (value === null) return null;
  return typeof value === "number" ? value : value.toNumber();
}

export interface ShipperContactDto {
  id: string;
  name: string;
  phone: string | null;
  email: string;
}

/** Carrier as shown on cards: `name` is the public display name (company name, else person name). */
export interface UserSummaryDto {
  id: string;
  name: string;
  ratingAvg: number;
  ratingCount: number;
}

/** Prisma select for UserSummaryDto (use with toUserSummary). */
export const carrierSummarySelect = {
  id: true,
  name: true,
  companyName: true,
  ratingAvg: true,
  ratingCount: true,
} as const satisfies Prisma.UserSelect;

export function displayName(u: { name: string; companyName?: string | null }): string {
  return u.companyName?.trim() || u.name;
}

export interface VehiclePhotoDto {
  id: string;
  url: string;
  isCover: boolean;
}

export interface VehicleBlockDto {
  id: string;
  vehicleId: string;
  startAt: string;
  endAt: string;
  reason: VehicleBlockReason;
  note: string | null;
  createdAt: string;
}

export type VehicleStatusDto =
  | { kind: "AVAILABLE" }
  | { kind: "ON_TRIP"; until: string }
  | { kind: "UNAVAILABLE"; until: string; reason: VehicleBlockReason };

export interface VehicleDto {
  id: string;
  plate: string;
  type: VehicleType;
  totalVolumeM3: number;
  maxWeightKg: number;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  createdAt: string;
  /** Ordered by sortOrder; the cover first */
  photos?: VehiclePhotoDto[];
}

export interface ListingDto {
  id: string;
  vehicleId: string;
  carrierId: string;
  originCity: string;
  destinationCity: string;
  stops: string[];
  departureAt: string;
  arrivalAt: string;
  emptyVolumeM3: number;
  emptyWeightKg: number;
  remainingVolumeM3: number;
  remainingWeightKg: number;
  priceType: PriceType;
  price: number;
  acceptedCargoTypes: CargoType[];
  status: ListingStatus;
  /** Set while INACTIVE */
  inactiveUntil: string | null;
  inactiveReason: VehicleBlockReason | null;
  notes: string | null;
  createdAt: string;
  carrier?: UserSummaryDto;
  vehicle?: Pick<VehicleDto, "id" | "plate" | "type" | "lengthCm" | "widthCm" | "heightCm">;
}

export interface BookingDto {
  id: string;
  listingId: string;
  shipperId: string;
  volumeM3: number;
  weightKg: number;
  cargoType: CargoType;
  isFragile: boolean;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  description: string | null;
  offeredPrice: number | null;
  status: BookingStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  listing?: ListingDto;
  /** Shippers are customers and are never rated, so no rating fields here. */
  shipper?: ShipperContactDto;
  /** Whether the current viewer already reviewed this booking */
  reviewedByViewer?: boolean;
}

export interface NotificationDto {
  id: string;
  type: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
}

export function toUserSummary(
  u: Pick<User, "id" | "name" | "ratingAvg" | "ratingCount"> & { companyName?: string | null },
): UserSummaryDto {
  return { id: u.id, name: displayName(u), ratingAvg: u.ratingAvg, ratingCount: u.ratingCount };
}

/** Cover first, then by sortOrder. */
export function toVehiclePhotoDtos(photos: VehiclePhoto[]): VehiclePhotoDto[] {
  return [...photos]
    .sort((a, b) => Number(b.isCover) - Number(a.isCover) || a.sortOrder - b.sortOrder)
    .map((p) => ({ id: p.id, url: uploadUrl(p.storageKey), isCover: p.isCover }));
}

export function toVehicleBlockDto(b: VehicleBlock): VehicleBlockDto {
  return {
    id: b.id,
    vehicleId: b.vehicleId,
    startAt: b.startAt.toISOString(),
    endAt: b.endAt.toISOString(),
    reason: b.reason,
    note: b.note,
    createdAt: b.createdAt.toISOString(),
  };
}

export function toVehicleStatusDto(s: VehicleStatus): VehicleStatusDto {
  switch (s.kind) {
    case "AVAILABLE":
      return { kind: "AVAILABLE" };
    case "ON_TRIP":
      return { kind: "ON_TRIP", until: s.until.toISOString() };
    case "UNAVAILABLE":
      return { kind: "UNAVAILABLE", until: s.until.toISOString(), reason: s.reason };
  }
}

export function toVehicleDto(v: Vehicle & { photos?: VehiclePhoto[] }): VehicleDto {
  return {
    id: v.id,
    plate: v.plate,
    type: v.type,
    totalVolumeM3: num(v.totalVolumeM3),
    maxWeightKg: v.maxWeightKg,
    lengthCm: v.lengthCm,
    widthCm: v.widthCm,
    heightCm: v.heightCm,
    createdAt: v.createdAt.toISOString(),
    photos: v.photos ? toVehiclePhotoDtos(v.photos) : undefined,
  };
}

type ListingWithRelations = CapacityListing & {
  carrier?: Pick<User, "id" | "name" | "ratingAvg" | "ratingCount"> & { companyName?: string | null };
  vehicle?: Pick<Vehicle, "id" | "plate" | "type" | "lengthCm" | "widthCm" | "heightCm">;
};

export function toListingDto(l: ListingWithRelations): ListingDto {
  return {
    id: l.id,
    vehicleId: l.vehicleId,
    carrierId: l.carrierId,
    originCity: l.originCity,
    destinationCity: l.destinationCity,
    stops: l.stops,
    departureAt: l.departureAt.toISOString(),
    arrivalAt: l.arrivalAt.toISOString(),
    emptyVolumeM3: num(l.emptyVolumeM3),
    emptyWeightKg: l.emptyWeightKg,
    remainingVolumeM3: num(l.remainingVolumeM3),
    remainingWeightKg: l.remainingWeightKg,
    priceType: l.priceType,
    price: num(l.price),
    acceptedCargoTypes: l.acceptedCargoTypes,
    status: l.status,
    inactiveUntil: l.inactiveUntil?.toISOString() ?? null,
    inactiveReason: l.inactiveReason,
    notes: l.notes,
    createdAt: l.createdAt.toISOString(),
    carrier: l.carrier ? toUserSummary(l.carrier) : undefined,
    vehicle: l.vehicle
      ? {
          id: l.vehicle.id,
          plate: l.vehicle.plate,
          type: l.vehicle.type,
          lengthCm: l.vehicle.lengthCm,
          widthCm: l.vehicle.widthCm,
          heightCm: l.vehicle.heightCm,
        }
      : undefined,
  };
}

type BookingWithRelations = Booking & {
  listing?: ListingWithRelations;
  shipper?: Pick<User, "id" | "name" | "phone" | "email">;
  reviews?: { authorId: string }[];
};

export function toBookingDto(b: BookingWithRelations, viewerId?: string): BookingDto {
  return {
    id: b.id,
    listingId: b.listingId,
    shipperId: b.shipperId,
    volumeM3: num(b.volumeM3),
    weightKg: b.weightKg,
    cargoType: b.cargoType,
    isFragile: b.isFragile,
    lengthCm: b.lengthCm,
    widthCm: b.widthCm,
    heightCm: b.heightCm,
    description: b.description,
    offeredPrice: num(b.offeredPrice),
    status: b.status,
    rejectionReason: b.rejectionReason,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
    listing: b.listing ? toListingDto(b.listing) : undefined,
    shipper: b.shipper
      ? { id: b.shipper.id, name: b.shipper.name, phone: b.shipper.phone, email: b.shipper.email }
      : undefined,
    reviewedByViewer: viewerId && b.reviews ? b.reviews.some((r) => r.authorId === viewerId) : undefined,
  };
}

export function toNotificationDto(n: Notification): NotificationDto {
  return {
    id: n.id,
    type: n.type,
    message: n.message,
    link: n.link,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  };
}

export function toAdminUserDto(u: User): AdminUserDto {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive,
    ratingAvg: u.ratingAvg,
    ratingCount: u.ratingCount,
    createdAt: u.createdAt.toISOString(),
  };
}
