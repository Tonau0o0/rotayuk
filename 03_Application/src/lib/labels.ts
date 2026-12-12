import type {
  BodyType,
  CargoType,
  DelayReason,
  OfferDirection,
  OfferStatus,
  RadarType,
  Role,
  ShipmentStatus,
  VehicleListingStatus,
  VerificationStatus,
} from "@/lib/domain/types";

/** Alan kodlarının Türkçe arayüz etiketleri. */
export const ROLE_LABELS: Record<Role, string> = { SHIPPER: "Yük Sahibi", CARRIER: "Taşıyıcı", ADMIN: "Yönetici" };

export const BODY_TYPE_LABELS: Record<BodyType, string> = {
  FRIGORIFIK: "Frigorifik",
  TENTELI: "Tenteli",
  DAMPERLI: "Damperli",
  ADR: "ADR",
  ACIK: "Açık",
};

export const CARGO_TYPE_LABELS: Record<CargoType, string> = {
  GENEL: "Genel yük",
  GIDA: "Gıda",
  DONMUS_GIDA: "Donmuş gıda",
  TEKSTIL: "Tekstil",
  INSAAT: "İnşaat malzemesi",
  DOKME: "Dökme yük",
  MAKINE: "Makine / ekipman",
  TEHLIKELI_MADDE: "Tehlikeli madde",
};

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  TASLAK: "Taslak",
  ILAN_ACIK: "İlan Açık",
  TEKLIF_BEKLIYOR: "Teklif Bekliyor",
  ESLESTI: "Eşleşti",
  YOLDA: "Yolda",
  TESLIM_EDILDI: "Teslim Edildi",
  TAMAMLANDI: "Tamamlandı",
  IPTAL_EDILDI: "İptal Edildi",
};

export const VEHICLE_LISTING_STATUS_LABELS: Record<VehicleListingStatus, string> = {
  ACTIVE: "Yayında",
  MATCHED: "Eşleşti",
  CANCELLED: "İptal Edildi",
};

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  PENDING: "Bekliyor",
  ACCEPTED: "Kabul edildi",
  REJECTED: "Reddedildi",
  WITHDRAWN: "Geri çekildi",
};

export const OFFER_DIRECTION_LABELS: Record<OfferDirection, string> = {
  CARRIER_OFFER: "Taşıyıcı teklifi",
  SHIPPER_REQUEST: "Yük sahibi talebi",
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  PENDING: "Doğrulanmamış",
  VERIFIED: "Doğrulandı",
  REJECTED: "Reddedildi",
};

export const DELAY_REASON_LABELS: Record<DelayReason, string> = {
  ARIZA: "Arıza",
  KAZA: "Kaza",
  HAVA_MUHALEFETI: "Hava muhalefeti",
};

export const RADAR_TYPE_LABELS: Record<RadarType, string> = { FIXED_RADAR: "Sabit radar", CHECKPOINT: "Çevirme / denetim" };
