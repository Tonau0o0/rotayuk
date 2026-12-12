import { DomainError } from "./errors";
import type { Capacity, ListingStatus } from "./types";

/**
 * A listing whose remaining capacity drops below either threshold is
 * considered full: no realistic cargo fits into 50 litres or 10 kg.
 */
export const FULL_THRESHOLD: Readonly<Capacity> = Object.freeze({
  volumeM3: 0.05,
  weightKg: 10,
});

/** Volumes are stored as DECIMAL(10,2); keep arithmetic on the same grid. */
export function roundVolume(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundWeight(value: number): number {
  return Math.round(value);
}

export type CapacityDimension = "VOLUME" | "WEIGHT";

export interface CapacityShortfall {
  dimension: CapacityDimension;
  requested: number;
  available: number;
}

export type CapacityCheckResult =
  | { fits: true }
  | { fits: false; shortfalls: CapacityShortfall[] };

function assertValidCapacity(capacity: Capacity, label: string, allowZero: boolean): void {
  const { volumeM3, weightKg } = capacity;
  const invalid = (n: number) => !Number.isFinite(n) || (allowZero ? n < 0 : n <= 0);
  if (invalid(volumeM3) || invalid(weightKg)) {
    throw new DomainError("INVALID_CAPACITY", `${label} geçersiz.`, { capacity });
  }
}

/**
 * Checks whether the requested cargo fits into the remaining capacity.
 * BOTH volume AND weight must fit; every failing dimension is reported.
 */
export function checkCapacity(remaining: Capacity, requested: Capacity): CapacityCheckResult {
  assertValidCapacity(remaining, "Kalan kapasite", true);
  assertValidCapacity(requested, "Talep edilen kapasite", false);

  const shortfalls: CapacityShortfall[] = [];
  if (roundVolume(requested.volumeM3) > roundVolume(remaining.volumeM3)) {
    shortfalls.push({ dimension: "VOLUME", requested: requested.volumeM3, available: remaining.volumeM3 });
  }
  if (roundWeight(requested.weightKg) > roundWeight(remaining.weightKg)) {
    shortfalls.push({ dimension: "WEIGHT", requested: requested.weightKg, available: remaining.weightKg });
  }

  return shortfalls.length === 0 ? { fits: true } : { fits: false, shortfalls };
}

/** Throws INSUFFICIENT_CAPACITY unless the cargo fits in both dimensions. */
export function assertCapacityFits(remaining: Capacity, requested: Capacity): void {
  const result = checkCapacity(remaining, requested);
  if (!result.fits) {
    const parts = result.shortfalls.map((s) =>
      s.dimension === "VOLUME"
        ? `hacim (istenen ${s.requested} m³, kalan ${s.available} m³)`
        : `ağırlık (istenen ${s.requested} kg, kalan ${s.available} kg)`,
    );
    throw new DomainError("INSUFFICIENT_CAPACITY", `Yetersiz kapasite: ${parts.join(", ")}.`, {
      shortfalls: result.shortfalls,
    });
  }
}

/** Remaining capacity after an approved booking is deducted. */
export function deductCapacity(remaining: Capacity, requested: Capacity): Capacity {
  assertCapacityFits(remaining, requested);
  return {
    volumeM3: roundVolume(remaining.volumeM3 - requested.volumeM3),
    weightKg: roundWeight(remaining.weightKg - requested.weightKg),
  };
}

/**
 * Remaining capacity after an approved booking is released (cancelled).
 * Never exceeds the listing's original empty capacity.
 */
export function releaseCapacity(remaining: Capacity, released: Capacity, total: Capacity): Capacity {
  assertValidCapacity(remaining, "Kalan kapasite", true);
  assertValidCapacity(released, "İade edilen kapasite", false);
  return {
    volumeM3: Math.min(roundVolume(remaining.volumeM3 + released.volumeM3), roundVolume(total.volumeM3)),
    weightKg: Math.min(roundWeight(remaining.weightKg + released.weightKg), roundWeight(total.weightKg)),
  };
}

export function isEffectivelyFull(remaining: Capacity, threshold: Capacity = FULL_THRESHOLD): boolean {
  return remaining.volumeM3 < threshold.volumeM3 || remaining.weightKg < threshold.weightKg;
}

/**
 * Derives the listing status after its remaining capacity changed.
 * Only ACTIVE <-> FULL are system-driven; CANCELLED/COMPLETED are terminal
 * and never touched here.
 */
export function resolveStatusAfterCapacityChange(current: ListingStatus, remaining: Capacity): ListingStatus {
  if (current !== "ACTIVE" && current !== "FULL") return current;
  return isEffectivelyFull(remaining) ? "FULL" : "ACTIVE";
}

/** Fill ratio in [0, 1]: how much of the remaining capacity the cargo uses (tightest dimension). */
export function fillRatio(remaining: Capacity, requested: Capacity): number {
  if (remaining.volumeM3 <= 0 || remaining.weightKg <= 0) return 0;
  const ratio = Math.max(requested.volumeM3 / remaining.volumeM3, requested.weightKg / remaining.weightKg);
  return Math.min(1, Math.max(0, ratio));
}
