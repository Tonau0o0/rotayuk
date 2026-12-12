import { randomUUID } from "node:crypto";
import { STORAGE_KEY_PATTERN } from "@/lib/uploads";

export interface StoredObject {
  body: Buffer;
  contentType: string;
}

/**
 * Binary object storage behind an interface, so the local-disk development
 * implementation can be swapped for S3 (or similar) without touching callers.
 * Keys are always server-generated (see generateStorageKey).
 */
export interface StorageService {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** null when the object does not exist */
  get(key: string): Promise<StoredObject | null>;
  /** Idempotent: deleting a missing object is not an error */
  delete(key: string): Promise<void>;
}

/** Random key; the user's file name is never used. */
export function generateStorageKey(): string {
  return `${randomUUID()}.webp`;
}

export function isValidStorageKey(key: string): boolean {
  return STORAGE_KEY_PATTERN.test(key);
}
