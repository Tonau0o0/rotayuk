import type {
  DelayReport,
  LoadListing,
  LocationPing,
  Notification,
  Offer,
  Review,
  Shipment,
  User,
  Vehicle,
  VehicleListing,
} from "@/generated/prisma/client";

/**
 * API ve sayfalara çıkan veri. Teslim kodu yalnızca `toShipmentDto` içinde ve yalnızca
 * sevkiyatın yük sahibine eklenir (FR-10).
 */

type UserSummary = Pick<User, "id" | "name" | "ratingAvg" | "ratingCount">;
export const userSummarySelect = { id: true, name: true, ratingAvg: true, ratingCount: true } as const;

const toUserSummary = (u: UserSummary) => ({ id: u.id, name: u.name, ratingAvg: u.ratingAvg, ratingCount: u.ratingCount });

/** Karşı tarafa gösterilen araç bilgisi; plaka ve belge numarası içermez. */
export const toPublicVehicleDto = (v: Vehicle) => ({
  id: v.id,
  bodyType: v.bodyType,
  maxTonnage: Number(v.maxTonnage),
  coolingMinC: v.coolingMinC,
  coolingMaxC: v.coolingMaxC,
  verificationStatus: v.verificationStatus,
});
export type PublicVehicleDto = ReturnType<typeof toPublicVehicleDto>;

export const toVehicleDto = (v: Vehicle) => ({ ...toPublicVehicleDto(v), plate: v.plate, documentNo: v.documentNo });
export type VehicleDto = ReturnType<typeof toVehicleDto>;

export const toLoadDto = (l: LoadListing & { shipper: UserSummary }) => ({
  id: l.id,
  listingNo: l.listingNo,
  originCity: l.originCity,
  destinationCity: l.destinationCity,
  cargoType: l.cargoType,
  weightTons: Number(l.weightTons),
  loadingAt: l.loadingAt.toISOString(),
  requiredBodyType: l.requiredBodyType,
  requiresColdChain: l.requiresColdChain,
  requiredTempC: l.requiredTempC,
  requiresAdr: l.requiresAdr,
  notes: l.notes,
  status: l.status,
  shipper: toUserSummary(l.shipper),
});
export type LoadDto = ReturnType<typeof toLoadDto>;

export const toVehicleListingDto = (l: VehicleListing & { vehicle: Vehicle; carrier: UserSummary }) => ({
  id: l.id,
  listingNo: l.listingNo,
  originCity: l.originCity,
  destinationCity: l.destinationCity,
  availableFrom: l.availableFrom.toISOString(),
  availableTo: l.availableTo.toISOString(),
  status: l.status,
  vehicle: toPublicVehicleDto(l.vehicle),
  carrier: toUserSummary(l.carrier),
});
export type VehicleListingDto = ReturnType<typeof toVehicleListingDto>;

export type OfferRow = Offer & {
  load: LoadListing;
  vehicle: Vehicle;
  carrier: UserSummary;
  shipper: UserSummary;
  shipment: { id: string } | null;
};

export const toOfferDto = (o: OfferRow) => ({
  id: o.id,
  direction: o.direction,
  status: o.status,
  createdAt: o.createdAt.toISOString(),
  load: {
    id: o.load.id,
    listingNo: o.load.listingNo,
    originCity: o.load.originCity,
    destinationCity: o.load.destinationCity,
    weightTons: Number(o.load.weightTons),
    loadingAt: o.load.loadingAt.toISOString(),
  },
  vehicle: toPublicVehicleDto(o.vehicle),
  carrier: toUserSummary(o.carrier),
  shipper: toUserSummary(o.shipper),
  shipmentId: o.shipment?.id ?? null,
});
export type OfferDto = ReturnType<typeof toOfferDto>;

export type ShipmentRow = Shipment & {
  load: LoadListing & { shipper: UserSummary };
  vehicle: Vehicle;
  carrier: UserSummary;
  delays: DelayReport[];
  reviews: (Review & { author: { name: string } })[];
};

const iso = (d: Date | null) => d?.toISOString() ?? null;

export function toShipmentDto(s: ShipmentRow, viewerId: string) {
  return {
    id: s.id,
    status: s.load.status,
    load: toLoadDto(s.load),
    carrier: toUserSummary(s.carrier),
    vehicle: { ...toPublicVehicleDto(s.vehicle), plate: s.vehicle.plate },
    matchedAt: s.matchedAt.toISOString(),
    departedAt: iso(s.departedAt),
    deliveredAt: iso(s.deliveredAt),
    cancelledAt: iso(s.cancelledAt),
    cancelReason: s.cancelReason,
    delays: s.delays.map((d) => ({ id: d.id, reason: d.reason, minutes: d.minutes, createdAt: d.createdAt.toISOString() })),
    reviews: s.reviews.map((r) => ({
      id: r.id,
      authorId: r.authorId,
      authorName: r.author.name,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
    ...(viewerId === s.shipperId ? { deliveryCode: s.deliveryCode, failedCodeAttempts: s.failedCodeAttempts, codeRenewals: s.codeRenewals } : {}),
  };
}
export type ShipmentDto = ReturnType<typeof toShipmentDto>;

export const toLocationDto = (p: LocationPing) => ({ lat: p.lat, lng: p.lng, recordedAt: p.recordedAt.toISOString() });
export type LocationDto = ReturnType<typeof toLocationDto>;

export const toNotificationDto = (n: Notification) => ({
  id: n.id,
  type: n.type,
  message: n.message,
  link: n.link,
  isRead: n.isRead,
  createdAt: n.createdAt.toISOString(),
});
export type NotificationDto = ReturnType<typeof toNotificationDto>;
