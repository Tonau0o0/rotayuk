import type {
  BookingStatus,
  CargoType,
  ListingStatus,
  PriceType,
  Role,
  VehicleType,
} from "@/lib/domain/types";

/** Turkish UI labels for English domain codes. */

export const ROLE_LABELS: Record<Role, string> = {
  CARRIER: "Taşıyıcı",
  SHIPPER: "Yük Sahibi",
  ADMIN: "Yönetici",
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  TRUCK_TRAILER: "TIR",
  TRUCK: "Kamyon",
  LIGHT_TRUCK: "Kamyonet",
  PANEL_VAN: "Panelvan",
};

export const PRICE_TYPE_LABELS: Record<PriceType, string> = {
  PER_M3: "m³ başına",
  PER_KG: "kg başına",
  FIXED: "Sabit (rezervasyon başına)",
};

export const PRICE_UNIT_SUFFIX: Record<PriceType, string> = {
  PER_M3: "/ m³",
  PER_KG: "/ kg",
  FIXED: "sabit",
};

export const CARGO_TYPE_LABELS: Record<CargoType, string> = {
  GENERAL: "Genel kargo",
  PALLET: "Palet",
  PARCEL: "Koli / paket",
  FURNITURE: "Mobilya / ev eşyası",
  FOOD: "Gıda (kuru)",
  TEXTILE: "Tekstil",
  ELECTRONICS: "Elektronik",
  CONSTRUCTION: "İnşaat malzemesi",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  ACTIVE: "Aktif",
  FULL: "Dolu",
  CANCELLED: "İptal",
  COMPLETED: "Tamamlandı",
  INACTIVE: "Kullanılamıyor",
};

export { BLOCK_REASON_LABELS } from "@/lib/domain/vehicle-availability";

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Beklemede",
  APPROVED: "Onaylandı",
  REJECTED: "Reddedildi",
  CANCELLED: "İptal",
  LOADED: "Yüklendi",
  IN_TRANSIT: "Yolda",
  DELIVERED: "Teslim edildi",
};

/** Button labels for the carrier's next trip step. */
export const TRIP_ACTION_LABELS: Record<"LOADED" | "IN_TRANSIT" | "DELIVERED", string> = {
  LOADED: "Yüklendi olarak işaretle",
  IN_TRANSIT: "Yola çıktı",
  DELIVERED: "Teslim edildi",
};
