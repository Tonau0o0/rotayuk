/** Alan katmanının iş kuralı ihlalleri. API katmanı `code` değerini HTTP durumuna çevirir. */
export type DomainErrorCode =
  | "INVALID_TRANSITION"
  | "ACTOR_NOT_ALLOWED"
  | "INCOMPATIBLE"
  | "CANCEL_NOT_ALLOWED"
  | "INVALID_DELIVERY_CODE"
  | "DELIVERY_CODE_LOCKED"
  | "REVIEW_TOO_EARLY"
  | "REVIEW_DUPLICATE"
  | "REVIEW_FORBIDDEN"
  | "LISTING_NOT_AVAILABLE"
  | "OFFER_NOT_PENDING"
  | "OFFER_DUPLICATE"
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
