import { fillRatio, roundVolume, roundWeight } from "./capacity";
import { estimatePrice } from "./pricing";
import type { Capacity, PriceType } from "./types";

/**
 * MVP match score (0–100), a weighted sum of five normalized components.
 * Weights sum to 1. Future: map-based route deviation, bin packing, dynamic pricing.
 */
export const MATCH_WEIGHTS = Object.freeze({
  route: 0.35,
  date: 0.2,
  capacity: 0.2,
  price: 0.15,
  rating: 0.1,
});

/** Date proximity decays linearly to 0 over this many days. */
export const DATE_HORIZON_DAYS = 7;

/** Used to compare prices when the shipper did not specify cargo size. */
export const REFERENCE_CARGO: Readonly<Capacity> = Object.freeze({ volumeM3: 1, weightKg: 250 });

/** Neutral rating score for carriers without any review yet. */
export const UNRATED_SCORE = 0.6;

export interface MatchCriteria {
  originCity?: string;
  destinationCity?: string;
  date?: Date;
  volumeM3?: number;
  weightKg?: number;
}

export interface MatchCandidate {
  originCity: string;
  destinationCity: string;
  stops: ReadonlyArray<string>;
  departureAt: Date;
  remaining: Capacity;
  priceType: PriceType;
  price: number;
  carrierRatingAvg: number;
  carrierRatingCount: number;
}

export interface MatchBreakdown {
  route: number;
  date: number;
  capacity: number;
  price: number;
  rating: number;
}

export interface MatchScore {
  /** 0–100, rounded to an integer */
  total: number;
  /** Each component normalized to [0, 1] */
  breakdown: MatchBreakdown;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Case/diacritic-tolerant city comparison (Turkish locale: İ/ı aware). */
export function normalizeCity(city: string): string {
  return city.trim().toLocaleLowerCase("tr-TR");
}

function sameCity(a: string, b: string): boolean {
  return normalizeCity(a) === normalizeCity(b);
}

/**
 * Route fit:
 * - exact origin & destination → 1
 * - served via intermediate stops (pickup at origin/stop, drop at a later stop/destination) → 0.8
 * - only one end matches → 0.4
 * - nothing matches → 0
 * Unspecified ends are treated as matching.
 */
export function scoreRoute(candidate: MatchCandidate, criteria: MatchCriteria): number {
  const { originCity: from, destinationCity: to } = criteria;
  if (!from && !to) return 1;

  const path = [candidate.originCity, ...candidate.stops, candidate.destinationCity];
  const indexOf = (city: string) => path.findIndex((p) => sameCity(p, city));

  const originExact = !from || sameCity(candidate.originCity, from);
  const destinationExact = !to || sameCity(candidate.destinationCity, to);
  if (originExact && destinationExact) return 1;

  const pickupIndex = from ? indexOf(from) : 0;
  const dropIndex = to ? path.findLastIndex((p) => sameCity(p, to)) : path.length - 1;
  if (pickupIndex >= 0 && dropIndex >= 0 && pickupIndex < dropIndex) return 0.8;

  if (originExact || destinationExact) return 0.4;
  return 0;
}

export function scoreDate(departureAt: Date, desired?: Date): number {
  if (!desired) return 1;
  const days = Math.abs(departureAt.getTime() - desired.getTime()) / DAY_MS;
  return Math.max(0, 1 - days / DATE_HORIZON_DAYS);
}

/**
 * Capacity fit: 0 if the cargo does not fit; otherwise 0.5 + 0.5 × fill ratio,
 * so a well-utilized slot ranks above a huge mostly-empty one.
 */
export function scoreCapacity(remaining: Capacity, criteria: MatchCriteria): number {
  const requested: Capacity = {
    volumeM3: criteria.volumeM3 ?? 0,
    weightKg: criteria.weightKg ?? 0,
  };
  if (requested.volumeM3 <= 0 && requested.weightKg <= 0) return 1;

  // Partial criteria (only volume or only weight) are checked on the given dimension only.
  const fits =
    roundVolume(requested.volumeM3) <= roundVolume(remaining.volumeM3) &&
    roundWeight(requested.weightKg) <= roundWeight(remaining.weightKg);
  if (!fits) return 0;

  return 0.5 + 0.5 * fillRatio(remaining, requested);
}

export function scoreRating(avg: number, count: number): number {
  if (count <= 0) return UNRATED_SCORE;
  return Math.min(1, Math.max(0, avg / 5));
}

/** Cargo used for price comparison: the shipper's cargo, or a reference cargo. */
export function comparisonCargo(criteria: MatchCriteria): Capacity {
  return {
    volumeM3: criteria.volumeM3 && criteria.volumeM3 > 0 ? criteria.volumeM3 : REFERENCE_CARGO.volumeM3,
    weightKg: criteria.weightKg && criteria.weightKg > 0 ? criteria.weightKg : REFERENCE_CARGO.weightKg,
  };
}

/** Relative price score: cheapest candidate = 1, others = cheapest / own cost. */
export function scorePrice(cost: number, cheapestCost: number): number {
  if (cost <= 0) return 1;
  if (cheapestCost <= 0) return 0;
  return Math.min(1, cheapestCost / cost);
}

function weightedTotal(b: MatchBreakdown): number {
  const total =
    b.route * MATCH_WEIGHTS.route +
    b.date * MATCH_WEIGHTS.date +
    b.capacity * MATCH_WEIGHTS.capacity +
    b.price * MATCH_WEIGHTS.price +
    b.rating * MATCH_WEIGHTS.rating;
  return Math.round(total * 100);
}

/**
 * Scores a single candidate. `cheapestCost` is the lowest estimated cost among
 * the compared set (defaults to the candidate's own cost → full price score).
 */
export function computeMatchScore(
  candidate: MatchCandidate,
  criteria: MatchCriteria,
  cheapestCost?: number,
): MatchScore {
  const cost = estimatePrice(candidate.priceType, candidate.price, comparisonCargo(criteria));
  const breakdown: MatchBreakdown = {
    route: scoreRoute(candidate, criteria),
    date: scoreDate(candidate.departureAt, criteria.date),
    capacity: scoreCapacity(candidate.remaining, criteria),
    price: scorePrice(cost, cheapestCost ?? cost),
    rating: scoreRating(candidate.carrierRatingAvg, candidate.carrierRatingCount),
  };
  return { total: weightedTotal(breakdown), breakdown };
}

export interface RankedCandidate<T extends MatchCandidate> {
  candidate: T;
  score: MatchScore;
  estimatedCost: number;
}

/**
 * Scores and sorts candidates by match score (desc).
 * Ties are broken by earlier departure, then lower estimated cost.
 */
export function rankCandidates<T extends MatchCandidate>(
  candidates: ReadonlyArray<T>,
  criteria: MatchCriteria,
): RankedCandidate<T>[] {
  const cargo = comparisonCargo(criteria);
  const costs = candidates.map((c) => estimatePrice(c.priceType, c.price, cargo));
  const positiveCosts = costs.filter((c) => c > 0);
  const cheapest = positiveCosts.length > 0 ? Math.min(...positiveCosts) : 0;

  return candidates
    .map((candidate, i) => ({
      candidate,
      estimatedCost: costs[i],
      score: computeMatchScore(candidate, criteria, cheapest),
    }))
    .sort(
      (a, b) =>
        b.score.total - a.score.total ||
        a.candidate.departureAt.getTime() - b.candidate.departureAt.getTime() ||
        a.estimatedCost - b.estimatedCost,
    );
}
