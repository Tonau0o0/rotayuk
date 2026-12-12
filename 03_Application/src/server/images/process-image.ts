import sharp from "sharp";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/uploads";
import { AppError, badRequest } from "../errors";

/** Decoded formats we accept, verified from the file content (not the declared type). */
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** Decompression-bomb guard: ~40 MP */
const MAX_INPUT_PIXELS = 40_000_000;

export interface ProcessedImage {
  data: Buffer;
  contentType: "image/webp";
  width: number;
  height: number;
}

const unsupported = () =>
  new AppError("BAD_REQUEST", "Sadece JPEG, PNG ya da WebP görseller yüklenebilir.", 415);

/**
 * Validates and re-encodes an uploaded image:
 * - type: declared MIME AND the decoded content must be JPEG / PNG / WebP
 * - size: ≤ 5 MB
 * - output: WebP, longest side ≤ maxPx, EXIF orientation applied, ALL metadata
 *   (EXIF, GPS, ICC, XMP) dropped — sharp only keeps metadata when asked to.
 */
export async function processUploadedImage(file: unknown, maxPx: number): Promise<ProcessedImage> {
  if (!(file instanceof Blob) || file.size === 0) throw badRequest("Bir görsel dosyası seçin.");
  if (file.size > MAX_IMAGE_BYTES) {
    throw new AppError("BAD_REQUEST", "Görsel en fazla 5 MB olabilir.", 413);
  }
  if (!(ALLOWED_IMAGE_TYPES as ReadonlyArray<string>).includes(file.type)) throw unsupported();

  const input = Buffer.from(await file.arrayBuffer());
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw unsupported();
  }
  if (!format || !ALLOWED_FORMATS.has(format)) throw unsupported();

  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
      .rotate() // bake EXIF orientation in before metadata is dropped
      .resize({ width: maxPx, height: maxPx, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { data, contentType: "image/webp", width: info.width, height: info.height };
  } catch {
    throw badRequest("Görsel işlenemedi; dosya bozuk olabilir.");
  }
}
