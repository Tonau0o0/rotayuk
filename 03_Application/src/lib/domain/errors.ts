/** Alan katmanının iş kuralı ihlalleri. API katmanı `code` değerini HTTP durumuna çevirir. */
export type DomainErrorCode =
  | "INVALID_TRANSITION"
  | "INCOMPATIBLE"
  | "CANCEL_NOT_ALLOWED"
  | "INVALID_DELIVERY_CODE"
  | "DELIVERY_CODE_LOCKED"
  | "CODE_RENEWAL_NOT_ALLOWED"
  | "REVIEW_TOO_EARLY"
  | "REVIEW_DUPLICATE"
  | "REVIEW_FORBIDDEN"
  | "LISTING_NOT_AVAILABLE"
  | "OFFER_NOT_PENDING"
  | "OFFER_DUPLICATE"
  | "VEHICLE_IN_USE"
  | "VEHICLE_NOT_VERIFIED"
  | "DELAY_NOT_ALLOWED";

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
    /** İstemciye güvenle dönebilecek ek bilgi (ör. uyumsuzluk gerekçeleri). */
    readonly details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
