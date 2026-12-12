import { DomainError } from "./errors";
import { LIMITS, type ShipmentStatus } from "./types";

/** BR-03: sevkiyat durum makinesi (STP ST-1). Tabloda olmayan her geçiş geçersizdir. */

export const SHIPMENT_EVENTS = [
  "PUBLISH",
  "OFFER_RECEIVED",
  "OFFERS_CLEARED",
  "OFFER_ACCEPTED",
  "DEPART",
  "CODE_REJECTED",
  "CODE_ACCEPTED",
  "COMPLETE",
  "CANCEL",
] as const;
export type ShipmentEvent = (typeof SHIPMENT_EVENTS)[number];

export const TRANSITIONS: Readonly<Record<ShipmentStatus, Partial<Record<ShipmentEvent, ShipmentStatus>>>> = {
  TASLAK: { PUBLISH: "ILAN_ACIK" },
  ILAN_ACIK: { OFFER_RECEIVED: "TEKLIF_BEKLIYOR", CANCEL: "IPTAL_EDILDI" },
  TEKLIF_BEKLIYOR: {
    OFFER_RECEIVED: "TEKLIF_BEKLIYOR",
    OFFERS_CLEARED: "ILAN_ACIK",
    OFFER_ACCEPTED: "ESLESTI",
    CANCEL: "IPTAL_EDILDI",
  },
  ESLESTI: { DEPART: "YOLDA", CANCEL: "IPTAL_EDILDI" },
  YOLDA: { CODE_REJECTED: "YOLDA", CODE_ACCEPTED: "TESLIM_EDILDI", CANCEL: "IPTAL_EDILDI" },
  TESLIM_EDILDI: { COMPLETE: "TAMAMLANDI" },
  TAMAMLANDI: {},
  IPTAL_EDILDI: {},
};

export function transition(from: ShipmentStatus, event: ShipmentEvent): ShipmentStatus {
  const to = TRANSITIONS[from][event];
  if (!to) {
    throw new DomainError("INVALID_TRANSITION", "Sevkiyatın mevcut durumu bu işleme izin vermiyor.", { from, event });
  }
  return to;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** A-01: iki taraf puanladıysa veya teslimden 7 gün geçtiyse sevkiyat tamamlanır. */
export function shouldComplete(reviewCount: number, deliveredAt: Date, now: Date): boolean {
  return reviewCount >= 2 || now.getTime() - deliveredAt.getTime() >= LIMITS.completionDays * DAY_MS;
}
