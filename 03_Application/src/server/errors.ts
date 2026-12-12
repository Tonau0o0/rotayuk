import type { DomainErrorCode } from "@/lib/domain/errors";

export type AppErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "BAD_REQUEST";

/** Application-level (non-domain) failure with an HTTP status and Turkish message. */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;

  constructor(code: AppErrorCode, message: string, status: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export const unauthorized = (message = "Bu işlem için giriş yapmalısınız.") =>
  new AppError("UNAUTHORIZED", message, 401);
export const forbidden = (message = "Bu işlem için yetkiniz yok.") => new AppError("FORBIDDEN", message, 403);
export const notFound = (message = "Kayıt bulunamadı.") => new AppError("NOT_FOUND", message, 404);
export const conflict = (message: string) => new AppError("CONFLICT", message, 409);
export const badRequest = (message: string) => new AppError("BAD_REQUEST", message, 400);

export const DOMAIN_ERROR_STATUS: Readonly<Record<DomainErrorCode, number>> = {
  INSUFFICIENT_CAPACITY: 409,
  INVALID_CAPACITY: 422,
  INVALID_STATUS_TRANSITION: 409,
  TRANSITION_NOT_ALLOWED_FOR_ACTOR: 403,
  LISTING_NOT_BOOKABLE: 409,
  LISTING_DEPARTED: 422,
  CARGO_TYPE_NOT_ACCEPTED: 422,
  LISTING_HAS_ACTIVE_BOOKINGS: 409,
  BOOKING_NOT_REVIEWABLE: 409,
  SELF_REVIEW_NOT_ALLOWED: 403,
  REVIEW_NOT_ALLOWED: 403,
  CARGO_DIMENSIONS_EXCEED: 422,
  INVALID_TIME_RANGE: 422,
  VEHICLE_BLOCK_CONFLICT: 409,
  VEHICLE_SCHEDULE_CONFLICT: 409,
  BLOCK_ALREADY_ENDED: 409,
};
