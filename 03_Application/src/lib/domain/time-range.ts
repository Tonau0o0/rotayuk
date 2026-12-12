/**
 * Time ranges are HALF-OPEN: [start, end).
 * - Back-to-back ranges (a.end === b.start) do NOT overlap.
 * - A zero-length range (start === end) is treated as the instant `start`
 *   (listings may arrive at the same moment they depart).
 */
export interface TimeRange {
  start: Date;
  end: Date;
}

const ms = (d: Date) => d.getTime();

export function isZeroLength(r: TimeRange): boolean {
  return ms(r.start) === ms(r.end);
}

/** start <= at < end */
export function containsInstant(r: TimeRange, at: Date): boolean {
  return ms(r.start) <= ms(at) && ms(at) < ms(r.end);
}

export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  const aPoint = isZeroLength(a);
  const bPoint = isZeroLength(b);
  if (aPoint && bPoint) return ms(a.start) === ms(b.start);
  if (aPoint) return containsInstant(b, a.start);
  if (bPoint) return containsInstant(a, b.start);
  return ms(a.start) < ms(b.end) && ms(b.start) < ms(a.end);
}

/** A listing occupies its vehicle during [departureAt, arrivalAt). */
export function listingRange(l: { departureAt: Date; arrivalAt: Date }): TimeRange {
  return { start: l.departureAt, end: l.arrivalAt };
}

/** A vehicle block covers [startAt, endAt). */
export function blockRange(b: { startAt: Date; endAt: Date }): TimeRange {
  return { start: b.startAt, end: b.endAt };
}
