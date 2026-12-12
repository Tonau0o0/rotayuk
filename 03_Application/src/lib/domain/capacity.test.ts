import { describe, expect, it } from "vitest";
import {
  assertCapacityFits,
  checkCapacity,
  deductCapacity,
  fillRatio,
  FULL_THRESHOLD,
  isEffectivelyFull,
  releaseCapacity,
  resolveStatusAfterCapacityChange,
} from "./capacity";
import { DomainError } from "./errors";

describe("checkCapacity", () => {
  const remaining = { volumeM3: 8, weightKg: 2000 };

  it("fits when both volume and weight fit", () => {
    expect(checkCapacity(remaining, { volumeM3: 5, weightKg: 1500 })).toEqual({ fits: true });
  });

  it("fits on exact boundary", () => {
    expect(checkCapacity(remaining, { volumeM3: 8, weightKg: 2000 })).toEqual({ fits: true });
  });

  it("rejects when only volume exceeds", () => {
    const result = checkCapacity(remaining, { volumeM3: 9, weightKg: 100 });
    expect(result.fits).toBe(false);
    if (!result.fits) expect(result.shortfalls.map((s) => s.dimension)).toEqual(["VOLUME"]);
  });

  it("rejects when only weight exceeds (volume alone is not enough)", () => {
    const result = checkCapacity(remaining, { volumeM3: 1, weightKg: 2001 });
    expect(result.fits).toBe(false);
    if (!result.fits) expect(result.shortfalls.map((s) => s.dimension)).toEqual(["WEIGHT"]);
  });

  it("reports both shortfalls when both exceed", () => {
    const result = checkCapacity(remaining, { volumeM3: 10, weightKg: 3000 });
    expect(result.fits).toBe(false);
    if (!result.fits) expect(result.shortfalls).toHaveLength(2);
  });

  it("is robust to floating point noise on the 2-decimal grid", () => {
    expect(checkCapacity({ volumeM3: 0.3, weightKg: 100 }, { volumeM3: 0.1 + 0.2, weightKg: 100 }).fits).toBe(true);
  });

  it("throws on non-positive or non-finite requests", () => {
    expect(() => checkCapacity(remaining, { volumeM3: 0, weightKg: 10 })).toThrow(DomainError);
    expect(() => checkCapacity(remaining, { volumeM3: -1, weightKg: 10 })).toThrow(DomainError);
    expect(() => checkCapacity(remaining, { volumeM3: Number.NaN, weightKg: 10 })).toThrow(DomainError);
  });

  it("accepts zero remaining capacity but never fits anything into it", () => {
    expect(checkCapacity({ volumeM3: 0, weightKg: 0 }, { volumeM3: 0.01, weightKg: 1 }).fits).toBe(false);
  });
});

describe("assertCapacityFits", () => {
  it("throws INSUFFICIENT_CAPACITY with Turkish message", () => {
    try {
      assertCapacityFits({ volumeM3: 1, weightKg: 100 }, { volumeM3: 2, weightKg: 50 });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(DomainError);
      expect((e as DomainError).code).toBe("INSUFFICIENT_CAPACITY");
      expect((e as DomainError).message).toContain("hacim");
    }
  });
});

describe("deductCapacity", () => {
  it("subtracts both dimensions", () => {
    expect(deductCapacity({ volumeM3: 8, weightKg: 2000 }, { volumeM3: 2.5, weightKg: 750 })).toEqual({
      volumeM3: 5.5,
      weightKg: 1250,
    });
  });

  it("keeps the 2-decimal grid (no 0.30000000000000004)", () => {
    expect(deductCapacity({ volumeM3: 0.3, weightKg: 100 }, { volumeM3: 0.1, weightKg: 10 }).volumeM3).toBe(0.2);
  });

  it("refuses to go negative", () => {
    expect(() => deductCapacity({ volumeM3: 1, weightKg: 100 }, { volumeM3: 1, weightKg: 101 })).toThrow(
      DomainError,
    );
  });

  it("can drain capacity to exactly zero", () => {
    expect(deductCapacity({ volumeM3: 3, weightKg: 300 }, { volumeM3: 3, weightKg: 300 })).toEqual({
      volumeM3: 0,
      weightKg: 0,
    });
  });
});

describe("releaseCapacity", () => {
  const total = { volumeM3: 10, weightKg: 1000 };

  it("adds back released capacity", () => {
    expect(releaseCapacity({ volumeM3: 2, weightKg: 100 }, { volumeM3: 3, weightKg: 200 }, total)).toEqual({
      volumeM3: 5,
      weightKg: 300,
    });
  });

  it("never exceeds the listing's original capacity", () => {
    expect(releaseCapacity({ volumeM3: 9, weightKg: 950 }, { volumeM3: 3, weightKg: 200 }, total)).toEqual(total);
  });
});

describe("isEffectivelyFull / resolveStatusAfterCapacityChange", () => {
  it("is full when volume drops below threshold", () => {
    expect(isEffectivelyFull({ volumeM3: FULL_THRESHOLD.volumeM3 - 0.01, weightKg: 500 })).toBe(true);
  });

  it("is full when weight drops below threshold", () => {
    expect(isEffectivelyFull({ volumeM3: 5, weightKg: FULL_THRESHOLD.weightKg - 1 })).toBe(true);
  });

  it("is not full with usable capacity left", () => {
    expect(isEffectivelyFull({ volumeM3: 1, weightKg: 100 })).toBe(false);
  });

  it("ACTIVE → FULL when drained", () => {
    expect(resolveStatusAfterCapacityChange("ACTIVE", { volumeM3: 0, weightKg: 0 })).toBe("FULL");
  });

  it("FULL → ACTIVE when capacity is released", () => {
    expect(resolveStatusAfterCapacityChange("FULL", { volumeM3: 2, weightKg: 200 })).toBe("ACTIVE");
  });

  it("never touches CANCELLED / COMPLETED listings", () => {
    expect(resolveStatusAfterCapacityChange("CANCELLED", { volumeM3: 0, weightKg: 0 })).toBe("CANCELLED");
    expect(resolveStatusAfterCapacityChange("COMPLETED", { volumeM3: 5, weightKg: 500 })).toBe("COMPLETED");
  });
});

describe("fillRatio", () => {
  it("uses the tightest dimension", () => {
    expect(fillRatio({ volumeM3: 10, weightKg: 1000 }, { volumeM3: 2, weightKg: 800 })).toBeCloseTo(0.8);
  });

  it("is clamped to [0, 1]", () => {
    expect(fillRatio({ volumeM3: 1, weightKg: 100 }, { volumeM3: 5, weightKg: 50 })).toBe(1);
    expect(fillRatio({ volumeM3: 0, weightKg: 0 }, { volumeM3: 1, weightKg: 1 })).toBe(0);
  });
});
