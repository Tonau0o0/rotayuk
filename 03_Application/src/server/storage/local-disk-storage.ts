import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { isValidStorageKey, type StorageService, type StoredObject } from "./storage-service";

const CONTENT_TYPES: Record<string, string> = { ".webp": "image/webp" };

/**
 * Development storage: files live in a local folder (default `uploads/`,
 * git-ignored) and are served through GET /api/uploads/[key].
 */
export class LocalDiskStorage implements StorageService {
  constructor(private readonly rootDir: string) {}

  /** Resolves a key to a path strictly inside rootDir (rejects traversal / foreign keys). */
  private pathFor(key: string): string {
    if (!isValidStorageKey(key)) throw new Error(`Invalid storage key: ${key}`);
    const full = path.resolve(this.rootDir, key);
    if (path.dirname(full) !== path.resolve(this.rootDir)) throw new Error(`Invalid storage key: ${key}`);
    return full;
  }

  async put(key: string, body: Buffer): Promise<void> {
    const file = this.pathFor(key);
    await mkdir(this.rootDir, { recursive: true });
    await writeFile(file, body, { flag: "wx" }); // never overwrite
  }

  async get(key: string): Promise<StoredObject | null> {
    if (!isValidStorageKey(key)) return null;
    try {
      const body = await readFile(this.pathFor(key));
      return { body, contentType: CONTENT_TYPES[path.extname(key)] ?? "application/octet-stream" };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    if (!isValidStorageKey(key)) return;
    await rm(this.pathFor(key), { force: true });
  }
}
