import type { DomainErrorCode } from "./errors";
import type { ShipmentStatus } from "./types";

/** BR-05: puanlama kuralları (STP DT-4). */

export type ReviewDecision = { allowed: true } | { allowed: false; code: DomainErrorCode; reason: string };

export function canReview(input: { status: ShipmentStatus; isParty: boolean; alreadyReviewed: boolean }): ReviewDecision {
  if (!input.isParty) {
    return { allowed: false, code: "REVIEW_FORBIDDEN", reason: "Yalnızca sevkiyatın tarafları değerlendirme yapabilir." };
  }
  if (input.status !== "TESLIM_EDILDI" && input.status !== "TAMAMLANDI") {
    return { allowed: false, code: "REVIEW_TOO_EARLY", reason: "Sevkiyat teslim edilmeden değerlendirme yapılamaz." };
  }
  if (input.alreadyReviewed) {
    return { allowed: false, code: "REVIEW_DUPLICATE", reason: "Bu sevkiyatı daha önce değerlendirdiniz." };
  }
  return { allowed: true };
}

/** Yeni puan eklendikten sonraki ortalama. */
export function nextAverage(average: number, count: number, rating: number): { average: number; count: number } {
  return { average: (average * count + rating) / (count + 1), count: count + 1 };
}
