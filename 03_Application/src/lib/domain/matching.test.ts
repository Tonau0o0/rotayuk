import { describe, expect, it } from "vitest";
import {
  computeMatchScore,
  MATCH_WEIGHTS,
  normalizeCity,
  rankCandidates,
  scoreCapacity,
  scoreDate,
  scorePrice,
  scoreRating,
  scoreRoute,
  UNRATED_SCORE,
  type MatchCandidate,
} from "./matching";

const DAY = 24 * 60 * 60 * 1000;
const baseDate = new Date("2026-12-12T09:00:00+03:00");

function candidate(overrides: Partial<MatchCandidate> = {}): MatchCandidate {
  return {
    originCity: "İstanbul",
    destinationCity: "Ankara",
    stops: [],
    departureAt: baseDate,
    remaining: { volumeM3: 8, weightKg: 2000 },
    priceType: "PER_M3",
    price: 500,
    carrierRatingAvg: 4.5,
    carrierRatingCount: 10,
    ...overrides,
  };
}

describe("weights", () => {
  it("sum to 1", () => {
    const sum = Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1);
  });
});

describe("normalizeCity", () => {
  it("handles Turkish casing (İ/ı)", () => {
    expect(normalizeCity(" İZMİR ")).toBe(normalizeCity("izmir"));
    expect(normalizeCity("ISPARTA")).toBe("ısparta");
  });
});

describe("scoreRoute", () => {
  it("full score for exact origin and destination", () => {
    expect(scoreRoute(candidate(), { originCity: "istanbul", destinationCity: "ANKARA" })).toBe(1);
  });

  it("full score when no route criteria", () => {
    expect(scoreRoute(candidate(), {})).toBe(1);
  });

  it("0.8 when served via an intermediate stop", () => {
    const c = candidate({ destinationCity: "Ankara", stops: ["Bolu"] });
    expect(scoreRoute(c, { originCity: "İstanbul", destinationCity: "Bolu" })).toBe(0.8);
    expect(scoreRoute(c, { originCity: "Bolu", destinationCity: "Ankara" })).toBe(0.8);
  });

  it("does not match a stop in the wrong direction", () => {
    const c = candidate({ stops: ["Bolu"] });
    expect(scoreRoute(c, { originCity: "Bolu", destinationCity: "İstanbul" })).toBe(0);
  });

  it("0.4 when only one end matches", () => {
    expect(scoreRoute(candidate(), { originCity: "İstanbul", destinationCity: "İzmir" })).toBe(0.4);
  });

  it("0 when nothing matches", () => {
    expect(scoreRoute(candidate(), { originCity: "Bursa", destinationCity: "İzmir" })).toBe(0);
  });
});

describe("scoreDate", () => {
  it("1 when same time or no desired date", () => {
    expect(scoreDate(baseDate, baseDate)).toBe(1);
    expect(scoreDate(baseDate)).toBe(1);
  });

  it("decays linearly and symmetrically", () => {
    expect(scoreDate(new Date(baseDate.getTime() + 2 * DAY), baseDate)).toBeCloseTo(1 - 2 / 7);
    expect(scoreDate(new Date(baseDate.getTime() - 2 * DAY), baseDate)).toBeCloseTo(1 - 2 / 7);
  });

  it("floors at 0 beyond the horizon", () => {
    expect(scoreDate(new Date(baseDate.getTime() + 30 * DAY), baseDate)).toBe(0);
  });
});

describe("scoreCapacity", () => {
  const remaining = { volumeM3: 10, weightKg: 1000 };

  it("1 when no cargo size given", () => {
    expect(scoreCapacity(remaining, {})).toBe(1);
  });

  it("0 when cargo does not fit (weight)", () => {
    expect(scoreCapacity(remaining, { volumeM3: 1, weightKg: 1001 })).toBe(0);
  });

  it("0 when cargo does not fit (volume)", () => {
    expect(scoreCapacity(remaining, { volumeM3: 11, weightKg: 10 })).toBe(0);
  });

  it("prefers better utilization", () => {
    const tight = scoreCapacity(remaining, { volumeM3: 9, weightKg: 100 });
    const loose = scoreCapacity(remaining, { volumeM3: 1, weightKg: 100 });
    expect(tight).toBeGreaterThan(loose);
    expect(loose).toBeGreaterThanOrEqual(0.5);
    expect(scoreCapacity(remaining, { volumeM3: 10, weightKg: 1000 })).toBe(1);
  });

  it("supports partial criteria (only volume)", () => {
    expect(scoreCapacity(remaining, { volumeM3: 5 })).toBeCloseTo(0.75);
  });
});

describe("scorePrice / scoreRating", () => {
  it("cheapest gets 1, twice as expensive gets 0.5", () => {
    expect(scorePrice(100, 100)).toBe(1);
    expect(scorePrice(200, 100)).toBe(0.5);
  });

  it("free offers get 1", () => {
    expect(scorePrice(0, 0)).toBe(1);
  });

  it("rating normalized to 5, unrated is neutral", () => {
    expect(scoreRating(5, 3)).toBe(1);
    expect(scoreRating(2.5, 3)).toBe(0.5);
    expect(scoreRating(0, 0)).toBe(UNRATED_SCORE);
  });
});

describe("computeMatchScore", () => {
  it("perfect candidate scores 100", () => {
    const c = candidate({ carrierRatingAvg: 5, remaining: { volumeM3: 2, weightKg: 500 } });
    const score = computeMatchScore(c, {
      originCity: "İstanbul",
      destinationCity: "Ankara",
      date: baseDate,
      volumeM3: 2,
      weightKg: 500,
    });
    expect(score.total).toBe(100);
  });

  it("is bounded to [0, 100]", () => {
    const score = computeMatchScore(
      candidate({ carrierRatingAvg: 0, carrierRatingCount: 1, departureAt: new Date(baseDate.getTime() + 90 * DAY) }),
      { originCity: "Van", destinationCity: "Edirne", date: baseDate, volumeM3: 100, weightKg: 1 },
      1,
    );
    expect(score.total).toBeGreaterThanOrEqual(0);
    expect(score.total).toBeLessThanOrEqual(100);
  });
});

describe("rankCandidates", () => {
  it("sorts by score desc: exact route beats partial route", () => {
    const exact = candidate({ price: 600 });
    const partial = candidate({ destinationCity: "Konya", price: 600 });
    const ranked = rankCandidates([partial, exact], { originCity: "İstanbul", destinationCity: "Ankara" });
    expect(ranked[0].candidate).toBe(exact);
    expect(ranked[0].score.total).toBeGreaterThan(ranked[1].score.total);
  });

  it("cheaper offer wins when everything else is equal", () => {
    const cheap = candidate({ price: 300 });
    const pricey = candidate({ price: 900 });
    const ranked = rankCandidates([pricey, cheap], { volumeM3: 2, weightKg: 400 });
    expect(ranked[0].candidate).toBe(cheap);
    expect(ranked[0].score.breakdown.price).toBe(1);
    expect(ranked[1].score.breakdown.price).toBeCloseTo(1 / 3);
  });

  it("compares PER_M3, PER_KG and FIXED on the same cargo", () => {
    const perM3 = candidate({ priceType: "PER_M3", price: 500 }); // 2 m³ → 1000
    const perKg = candidate({ priceType: "PER_KG", price: 1 }); // 400 kg → 400
    const fixed = candidate({ priceType: "FIXED", price: 2000 }); // → 2000
    const ranked = rankCandidates([perM3, fixed, perKg], { volumeM3: 2, weightKg: 400 });
    expect(ranked.map((r) => r.estimatedCost)).toEqual([400, 1000, 2000]);
  });

  it("closer date ranks higher", () => {
    const near = candidate({ departureAt: new Date(baseDate.getTime() + 1 * DAY) });
    const far = candidate({ departureAt: new Date(baseDate.getTime() + 5 * DAY) });
    const ranked = rankCandidates([far, near], { date: baseDate });
    expect(ranked[0].candidate).toBe(near);
  });

  it("breaks ties by earlier departure", () => {
    const later = candidate({ departureAt: new Date(baseDate.getTime() + DAY) });
    const earlier = candidate();
    const ranked = rankCandidates([later, earlier], {});
    expect(ranked[0].candidate).toBe(earlier);
  });

  it("returns empty for empty input", () => {
    expect(rankCandidates([], {})).toEqual([]);
  });
});
