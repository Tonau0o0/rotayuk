import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "@/lib/uploads";
import { processUploadedImage } from "./process-image";

async function jpegWithExif(width: number, height: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 80, b: 40 } } })
    .jpeg()
    .withExif({
      IFD0: { Make: "TestCam" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "29/1 0/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

const asFile = (data: Buffer | string, type: string, name = "photo.jpg") =>
  new File([typeof data === "string" ? data : new Uint8Array(data)], name, { type });

describe("processUploadedImage", () => {
  it("re-encodes to WebP, resizes to the max side and strips EXIF / GPS", async () => {
    const input = await jpegWithExif(3200, 1600);
    const inputMeta = await sharp(input).metadata();
    expect(inputMeta.exif).toBeDefined();
    expect(inputMeta.orientation).toBe(6);

    const out = await processUploadedImage(asFile(input, "image/jpeg"), 1600);
    const meta = await sharp(out.data).metadata();

    expect(out.contentType).toBe("image/webp");
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.xmp).toBeUndefined();
    // EXIF orientation 6 (rotate 90°) is baked in before metadata is dropped: 3200×1600 → 1600×3200 → fit 1600
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(meta.height).toBeGreaterThan(meta.width!);
  });

  it("never enlarges small images", async () => {
    const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#fff" } })
      .png()
      .toBuffer();
    const out = await processUploadedImage(asFile(small, "image/png", "a.png"), 1600);
    expect([out.width, out.height]).toEqual([300, 200]);
  });

  it("rejects disallowed declared types", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).gif().toBuffer();
    await expect(processUploadedImage(asFile(gif, "image/gif", "a.gif"), 1600)).rejects.toMatchObject({ status: 415 });
  });

  it("rejects content that is not really an image (spoofed MIME type)", async () => {
    await expect(
      processUploadedImage(asFile("<svg onload=alert(1)>", "image/png", "x.png"), 1600),
    ).rejects.toMatchObject({ status: 415 });
  });

  it("rejects files over 5 MB and empty input", async () => {
    const big = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "big.jpg", { type: "image/jpeg" });
    await expect(processUploadedImage(big, 1600)).rejects.toMatchObject({ status: 413 });
    await expect(processUploadedImage(null, 1600)).rejects.toMatchObject({ status: 400 });
  });
});
