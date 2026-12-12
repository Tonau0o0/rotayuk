/** Alan sözlüğü: kodlar SRS terimlerini izler, Türkçe etiketler src/lib/labels.ts içindedir. */

export const ROLES = ["SHIPPER", "CARRIER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const BODY_TYPES = ["FRIGORIFIK", "TENTELI", "DAMPERLI", "ADR", "ACIK"] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const CARGO_TYPES = ["GENEL", "GIDA", "DONMUS_GIDA", "TEKSTIL", "INSAAT", "DOKME", "MAKINE", "TEHLIKELI_MADDE"] as const;
export type CargoType = (typeof CARGO_TYPES)[number];

export const VERIFICATION_STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const SHIPMENT_STATUSES = [
  "TASLAK",
  "ILAN_ACIK",
  "TEKLIF_BEKLIYOR",
  "ESLESTI",
  "YOLDA",
  "TESLIM_EDILDI",
  "TAMAMLANDI",
  "IPTAL_EDILDI",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const VEHICLE_LISTING_STATUSES = ["ACTIVE", "MATCHED", "CANCELLED"] as const;
export type VehicleListingStatus = (typeof VEHICLE_LISTING_STATUSES)[number];

export const OFFER_STATUSES = ["PENDING", "ACCEPTED", "REJECTED", "WITHDRAWN"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const OFFER_DIRECTIONS = ["CARRIER_OFFER", "SHIPPER_REQUEST"] as const;
export type OfferDirection = (typeof OFFER_DIRECTIONS)[number];

export const DELAY_REASONS = ["ARIZA", "KAZA", "HAVA_MUHALEFETI"] as const;
export type DelayReason = (typeof DELAY_REASONS)[number];

export const RADAR_TYPES = ["FIXED_RADAR", "CHECKPOINT"] as const;
export type RadarType = (typeof RADAR_TYPES)[number];

export interface LatLng {
  lat: number;
  lng: number;
}

/** SRS'teki sayısal sınırlar tek yerde tutulur. */
export const LIMITS = {
  password: { min: 8, max: 128 },
  tonnage: { min: 1, max: 40 },
  temperatureC: { min: -25, max: 15 },
  breakIntervalH: { min: 1, max: 4.5 },
  breakMinutes: 45,
  restStopRadiusKm: 15,
  radarRouteRadiusKm: 1,
  radarAlertKm: 2,
  cancelNoticeMinutes: 121, // KONTROLLÜ HATA: yalnız CI gösterimi, birleştirilmeyecek
  delayMinutes: { min: 15, max: 1440 },
  rating: { min: 1, max: 5 },
  commentLength: 500,
  deliveryCodeAttempts: 5,
  completionDays: 7,
} as const;
