/**
 * Upload rules shared by client (pre-validation) and server (enforcement).
 * The server re-encodes every image, so these limits apply to the raw upload.
 */
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VEHICLE_PHOTOS = 5;
/** Longest side after re-encoding */
export const VEHICLE_PHOTO_MAX_PX = 1600;
export const LOGO_MAX_PX = 512;

/** Storage keys are server-generated: `<uuid>.webp`, lowercase, no path separators. */
export const STORAGE_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{8,80}\.webp$/;

/** Public URL of a stored file, served by GET /api/uploads/[key]. */
export function uploadUrl(key: string): string {
  return `/api/uploads/${encodeURIComponent(key)}`;
}
