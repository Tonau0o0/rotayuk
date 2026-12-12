import { LIMITS, type ShipmentStatus } from "./types";

/** BR-04: iptal karar tablosu (STP DT-2). */

export type CancelActor = "PARTY" | "ADMIN";
export type CancelDecision = { allowed: true } | { allowed: false; reason: string };

const allow: CancelDecision = { allowed: true };
const deny = (reason: string): CancelDecision => ({ allowed: false, reason });

export function minutesUntil(target: Date, now: Date): number {
  return (target.getTime() - now.getTime()) / 60_000;
}

export function canCancel(status: ShipmentStatus, minutesToLoading: number, actor: CancelActor): CancelDecision {
  switch (status) {
    case "ILAN_ACIK":
    case "TEKLIF_BEKLIYOR":
      return actor === "PARTY" ? allow : deny("Eşleşmemiş ilanı yalnızca sahibi iptal edebilir.");
    case "ESLESTI":
      if (actor === "ADMIN" || minutesToLoading >= LIMITS.cancelNoticeMinutes) return allow;
      return deny("Yüklemeye 2 saatten az kaldığı için iptal yalnızca yönetici tarafından yapılabilir.");
    case "YOLDA":
      return actor === "ADMIN" ? allow : deny("Yoldaki sevkiyat yalnızca yönetici tarafından acil olarak iptal edilebilir.");
    default:
      return deny("Bu durumdaki sevkiyat iptal edilemez.");
  }
}
