import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LocalDiskStorage } from "./local-disk-storage";
import { generateStorageKey, isValidStorageKey } from "./storage-service";

let dir: string;
let storage: LocalDiskStorage;

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "uploads-test-"));
  storage = new LocalDiskStorage(dir);
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("storage keys", () => {
  it("are random, server-generated and unique", () => {
    const a = generateStorageKey();
    expect(isValidStorageKey(a)).toBe(true);
    expect(generateStorageKey()).not.toBe(a);
  });

  it("reject user-controlled names and traversal attempts", () => {
    for (const key of ["../etc/passwd", "..\\x.webp", "a/b.webp", "photo.jpg", "IMG_001.webp", ".webp", ""]) {
      expect(isValidStorageKey(key)).toBe(false);
    }
  });
});

describe("LocalDiskStorage", () => {
  it("put / get / delete round trip", async () => {
    const key = generateStorageKey();
    await storage.put(key, Buffer.from("data"));
    expect(await readdir(dir)).toEqual([key]);
    const obj = await storage.get(key);
    expect(obj?.body.toString()).toBe("data");
    expect(obj?.contentType).toBe("image/webp");
    await storage.delete(key);
    expect(await storage.get(key)).toBeNull();
    await expect(storage.delete(key)).resolves.toBeUndefined(); // idempotent
  });

  it("never overwrites an existing key", async () => {
    const key = generateStorageKey();
    await storage.put(key, Buffer.from("1"));
    await expect(storage.put(key, Buffer.from("2"))).rejects.toThrow();
  });

  it("refuses invalid keys", async () => {
    await expect(storage.put("../evil.webp", Buffer.from("x"))).rejects.toThrow(/Invalid storage key/);
    expect(await storage.get("../evil.webp")).toBeNull();
  });
});
