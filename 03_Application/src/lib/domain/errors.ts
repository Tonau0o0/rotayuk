/**
 * Business rule violations raised by the domain layer.
 * `code` is stable and machine-readable; the API layer maps it to an HTTP
 * status and a Turkish user-facing message.
 */
export type DomainErrorCode =
  | "INSUFFICIENT_CAPACITY"
  | "INVALID_CAPACITY"
  | "INVALID_STATUS_TRANSITION"
  | "TRANSITION_NOT_ALLOWED_FOR_ACTOR"
  | "LISTING_NOT_BOOKABLE"
  | "LISTING_DEPARTED"
  | "CARGO_TYPE_NOT_ACCEPTED"
  | "LISTING_HAS_ACTIVE_BOOKINGS"
  | "BOOKING_NOT_REVIEWABLE"
  | "SELF_REVIEW_NOT_ALLOWED"
  | "REVIEW_NOT_ALLOWED"
  | "CARGO_DIMENSIONS_EXCEED"
  | "INVALID_TIME_RANGE"
  | "VEHICLE_BLOCK_CONFLICT"
  | "VEHICLE_SCHEDULE_CONFLICT"
  | "BLOCK_ALREADY_ENDED";

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: DomainErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}
