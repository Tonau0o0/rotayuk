import { DomainError } from "./errors";

export interface Dimensions {
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
}

/** Kasa ölçülerinden (cm) hesaplanan iç hacim (m³); ölçü eksikse null. */
export function boxVolumeM3(d: Dimensions): number | null {
  if (!d.lengthCm || !d.widthCm || !d.heightCm) return null;
  return Math.round(((d.lengthCm * d.widthCm * d.heightCm) / 1_000_000) * 100) / 100;
}

/**
 * Yükün tek parça ölçüleri aracın kasasına sığıyor mu?
 * Yük zeminde 90° döndürülebilir (uzunluk/genişlik yer değiştirebilir), yükseklik sabittir.
 * Ölçülerden biri bilinmiyorsa kontrol yapılamaz ve true döner.
 */
export function cargoFitsInBox(cargo: Dimensions, box: Dimensions): boolean {
  const c = [cargo.lengthCm, cargo.widthCm, cargo.heightCm];
  const b = [box.lengthCm, box.widthCm, box.heightCm];
  if (c.some((v) => !v) || b.some((v) => !v)) return true;
  const [cl, cw, ch] = c as number[];
  const [bl, bw, bh] = b as number[];
  if (ch > bh) return false;
  return (cl <= bl && cw <= bw) || (cl <= bw && cw <= bl);
}

export function assertCargoFitsInBox(cargo: Dimensions, box: Dimensions): void {
  if (!cargoFitsInBox(cargo, box)) {
    throw new DomainError("CARGO_DIMENSIONS_EXCEED", "Yükün ölçüleri aracın kasasına sığmıyor.", { cargo, box });
  }
}
