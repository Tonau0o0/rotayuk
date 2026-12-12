import type { DomainErrorCode } from "@/lib/domain/errors";

export type AppErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "BAD_REQUEST";

/** Alan dışı uygulama hatası: HTTP durumu ve Türkçe kullanıcı mesajı taşır. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthorized = (message = "Bu işlem için giriş yapmalısınız.") => new AppError("UNAUTHORIZED", message, 401);
export const forbidden = (message = "Bu işlem için yetkiniz yok.") => new AppError("FORBIDDEN", message, 403);
export const notFound = (message = "Kayıt bulunamadı.") => new AppError("NOT_FOUND", message, 404);
export const conflict = (message: string) => new AppError("CONFLICT", message, 409);
export const badRequest = (message: string) => new AppError("BAD_REQUEST", message, 400);

export const DOMAIN_ERROR_STATUS: Readonly<Record<DomainErrorCode, number>> = {
  INVALID_TRANSITION: 409,
  INCOMPATIBLE: 422,
  CANCEL_NOT_ALLOWED: 409,
  INVALID_DELIVERY_CODE: 422,
  DELIVERY_CODE_LOCKED: 409,
  CODE_RENEWAL_NOT_ALLOWED: 409,
  REVIEW_TOO_EARLY: 409,
  REVIEW_DUPLICATE: 409,
  REVIEW_FORBIDDEN: 403,
  LISTING_NOT_AVAILABLE: 409,
  OFFER_NOT_PENDING: 409,
  OFFER_DUPLICATE: 409,
  VEHICLE_IN_USE: 409,
  VEHICLE_NOT_VERIFIED: 422,
  DELAY_NOT_ALLOWED: 409,
};
