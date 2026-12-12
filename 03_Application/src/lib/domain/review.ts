import { isReviewable } from "./booking-status";
import { DomainError } from "./errors";
import type { BookingStatus } from "./types";

export interface ReviewContext {
  bookingStatus: BookingStatus;
  shipperId: string;
  carrierId: string;
  authorId: string;
}

/**
 * Resolves who is being reviewed. Reviews are ONE-WAY: only the shipper of a
 * delivered booking rates the carrier. The shipper is the customer and is
 * never rated.
 */
export function resolveReviewTarget(ctx: ReviewContext): string {
  if (!isReviewable(ctx.bookingStatus)) {
    throw new DomainError("BOOKING_NOT_REVIEWABLE", "Sadece teslim edilmiş rezervasyonlar puanlanabilir.");
  }
  if (ctx.authorId !== ctx.shipperId) {
    throw new DomainError(
      "REVIEW_NOT_ALLOWED",
      ctx.authorId === ctx.carrierId
        ? "Taşıyıcılar yük sahiplerini puanlayamaz."
        : "Bu rezervasyonu puanlama yetkiniz yok.",
    );
  }
  // Kimse kendini puanlayamaz (taşıyıcı ile yük sahibi aynı kişi olsa bile).
  if (ctx.carrierId === ctx.authorId) {
    throw new DomainError("SELF_REVIEW_NOT_ALLOWED", "Kendinizi değerlendiremezsiniz.");
  }
  return ctx.carrierId;
}

/** Incremental average; result rounded to 2 decimals. */
export function addRatingToAverage(currentAvg: number, currentCount: number, rating: number): {
  ratingAvg: number;
  ratingCount: number;
} {
  const ratingCount = currentCount + 1;
  const ratingAvg = Math.round(((currentAvg * currentCount + rating) / ratingCount) * 100) / 100;
  return { ratingAvg, ratingCount };
}
