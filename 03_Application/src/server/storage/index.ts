import path from "node:path";
import { LocalDiskStorage } from "./local-disk-storage";
import type { StorageService } from "./storage-service";

export type { StorageService, StoredObject } from "./storage-service";
export { generateStorageKey, isValidStorageKey } from "./storage-service";

let instance: StorageService | undefined;

/**
 * The configured storage backend. Only "local" exists today
 * (UPLOAD_DIR, default ./uploads); an S3 implementation can be plugged in here.
 */
export function getStorage(): StorageService {
  instance ??= new LocalDiskStorage(path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads"));
  return instance;
}

/** Best-effort removal used after commits / failed transactions; never throws. */
export async function deleteStoredQuietly(key: string | null | undefined): Promise<void> {
  if (!key) return;
  try {
    await getStorage().delete(key);
  } catch (error) {
    console.error("[storage] delete failed", key, error);
  }
}
