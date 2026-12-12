import { describe, expect, it } from "vitest";
import { checkListingBookable, assertManualListingTransition } from "./listing";
import { listingOccupancy, occupancyPercent, averageOccupancy, isCompletedTrip } from "./occupancy";
import { containsInstant, rangesOverlap } from "./time-range";
import {
  assertValidBlockRange,
  assertVehicleScheduleFree,
  MAX_BLOCK_DAYS,
  planBlockCreation,
  planListingRestoration,
  resolveEarlyEnd,
  resolveListingBlockState,
  resolveVehicleStatus,
  type RestorableListing,
  type VehicleBlockLike,
  type VehicleListingLike,
} from "./vehicle-availability";

const H = 60 * 60 * 1000;
const D = 24 * H;
const NOW = new Date("2026-12-10T12:00:00Z");
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs);
const range = (s: number, e: number) => ({ start: at(s), end: at(e) });

function listing(over: Partial<VehicleListingLike> = {}): VehicleListingLike {
  return {
    id: "L1",
    status: "ACTIVE",
    originCity: "İstanbul",
    destinationCity: "Ankara",
    departureAt: at(2 * D),
    arrivalAt: at(2 * D + 6 * H),
    committedBookingCount: 0,
    ...over,
  };
}

function block(over: Partial<VehicleBlockLike> = {}): VehicleBlockLike {
  return { id: "B1", startAt: at(D), endAt: at(3 * D), reason: "RENTED", ...over };
}

// ---------------------------------------------------------------------------

describe("time ranges (half-open [start, end))", () => {
  it("overlapping ranges", () => {
    expect(rangesOverlap(range(0, 10), range(5, 15))).toBe(true);
    expect(rangesOverlap(range(0, 10), range(2, 3))).toBe(true); // containment
  });

  it("back-to-back ranges do not overlap (a.end === b.start)", () => {
    expect(rangesOverlap(range(0, 10), range(10, 20))).toBe(false);
    expect(rangesOverlap(range(10, 20), range(0, 10))).toBe(false);
  });

  it("1 ms of overlap is an overlap", () => {
    expect(rangesOverlap(range(0, 10), range(9, 20))).toBe(true);
  });

  it("zero-length range is an instant: inside at start, outside at end", () => {
    expect(rangesOverlap(range(0, 10), range(0, 0))).toBe(true);
    expect(rangesOverlap(range(0, 10), range(10, 10))).toBe(false);
    expect(rangesOverlap(range(5, 5), range(5, 5))).toBe(true);
    expect(rangesOverlap(range(5, 5), range(6, 6))).toBe(false);
  });

  it("containsInstant: start inclusive, end exclusive", () => {
    expect(containsInstant(range(0, 10), at(0))).toBe(true);
    expect(containsInstant(range(0, 10), at(9))).toBe(true);
    expect(containsInstant(range(0, 10), at(10))).toBe(false);
    expect(containsInstant(range(0, 10), at(-1))).toBe(false);
  });
});

// ---------------------------------------------------------------------------

describe("resolveVehicleStatus", () => {
  const trip = listing({ departureAt: at(-2 * H), arrivalAt: at(4 * H), committedBookingCount: 1 });

  it("AVAILABLE with nothing going on", () => {
    expect(resolveVehicleStatus({ listings: [listing()], blocks: [] }, NOW)).toEqual({ kind: "AVAILABLE" });
  });

  it("ON_TRIP while a departed listing with committed cargo has not arrived", () => {
    expect(resolveVehicleStatus({ listings: [trip], blocks: [] }, NOW)).toEqual({
      kind: "ON_TRIP",
      until: trip.arrivalAt,
      listingId: trip.id,
    });
  });

  it("ON_TRIP starts exactly at departure and ends exactly at arrival", () => {
    const l = listing({ departureAt: NOW, arrivalAt: at(H), committedBookingCount: 2 });
    expect(resolveVehicleStatus({ listings: [l], blocks: [] }, NOW).kind).toBe("ON_TRIP");
    expect(resolveVehicleStatus({ listings: [l], blocks: [] }, at(H)).kind).toBe("AVAILABLE");
    expect(resolveVehicleStatus({ listings: [l], blocks: [] }, at(-1)).kind).toBe("AVAILABLE");
  });

  it("a departed listing without committed cargo is not a trip", () => {
    const empty = { ...trip, committedBookingCount: 0 };
    expect(resolveVehicleStatus({ listings: [empty], blocks: [] }, NOW).kind).toBe("AVAILABLE");
  });

  it("cancelled / completed listings are not trips", () => {
    for (const status of ["CANCELLED", "COMPLETED", "INACTIVE"] as const) {
      expect(resolveVehicleStatus({ listings: [{ ...trip, status }], blocks: [] }, NOW).kind).toBe("AVAILABLE");
    }
  });

  it("UNAVAILABLE inside a block: start inclusive, end exclusive", () => {
    const b = block({ startAt: NOW, endAt: at(D), reason: "MAINTENANCE" });
    expect(resolveVehicleStatus({ listings: [], blocks: [b] }, NOW)).toEqual({
      kind: "UNAVAILABLE",
      until: b.endAt,
      reason: "MAINTENANCE",
    });
    expect(resolveVehicleStatus({ listings: [], blocks: [b] }, at(D - 1)).kind).toBe("UNAVAILABLE");
    expect(resolveVehicleStatus({ listings: [], blocks: [b] }, at(D)).kind).toBe("AVAILABLE");
    expect(resolveVehicleStatus({ listings: [], blocks: [b] }, at(-1)).kind).toBe("AVAILABLE");
  });

  it("a future block does not make the vehicle unavailable now", () => {
    expect(resolveVehicleStatus({ listings: [], blocks: [block()] }, NOW).kind).toBe("AVAILABLE");
  });
});

// ---------------------------------------------------------------------------

describe("assertValidBlockRange", () => {
  it("accepts a future range and a range that already started", () => {
    expect(() => assertValidBlockRange({ startAt: at(D), endAt: at(2 * D) }, NOW)).not.toThrow();
    expect(() => assertValidBlockRange({ startAt: at(-D), endAt: at(D) }, NOW)).not.toThrow();
  });

  it("end must be after start (equal is rejected)", () => {
    expect(() => assertValidBlockRange({ startAt: at(D), endAt: at(D) }, NOW)).toThrowError(
      expect.objectContaining({ code: "INVALID_TIME_RANGE" }),
    );
    expect(() => assertValidBlockRange({ startAt: at(D), endAt: at(D - 1) }, NOW)).toThrow();
  });

  it("end must be in the future: end === now is rejected, now + 1 ms accepted", () => {
    expect(() => assertValidBlockRange({ startAt: at(-D), endAt: NOW }, NOW)).toThrowError(
      expect.objectContaining({ code: "INVALID_TIME_RANGE" }),
    );
    expect(() => assertValidBlockRange({ startAt: at(-D), endAt: at(1) }, NOW)).not.toThrow();
  });

  it(`at most ${MAX_BLOCK_DAYS} days`, () => {
    expect(() => assertValidBlockRange({ startAt: NOW, endAt: at(MAX_BLOCK_DAYS * D) }, NOW)).not.toThrow();
    expect(() => assertValidBlockRange({ startAt: NOW, endAt: at(MAX_BLOCK_DAYS * D + 1) }, NOW)).toThrow();
  });
});

describe("planBlockCreation", () => {
  it("rejects a block overlapping a listing with committed cargo and names the listing", () => {
    const committed = listing({ committedBookingCount: 1, status: "FULL" });
    expect(() => planBlockCreation(block(), { listings: [committed], blocks: [] }, NOW)).toThrowError(
      expect.objectContaining({ code: "VEHICLE_BLOCK_CONFLICT", message: expect.stringContaining("İstanbul → Ankara") }),
    );
  });

  it("inactivates overlapping ACTIVE/FULL listings without committed cargo", () => {
    const a = listing({ id: "A" });
    const f = listing({ id: "F", status: "FULL", departureAt: at(D + H), arrivalAt: at(D + 5 * H) });
    const b = block();
    const plan = planBlockCreation(b, { listings: [a, f], blocks: [] }, NOW);
    expect(plan.inactivate).toEqual([
      { listingId: "A", inactiveUntil: b.endAt, inactiveReason: "RENTED" },
      { listingId: "F", inactiveUntil: b.endAt, inactiveReason: "RENTED" },
    ]);
  });

  it("ignores closed listings, even with committed cargo", () => {
    const closed = [
      listing({ id: "C", status: "CANCELLED", committedBookingCount: 1 }),
      listing({ id: "D", status: "COMPLETED", committedBookingCount: 1 }),
    ];
    expect(planBlockCreation(block(), { listings: closed, blocks: [] }, NOW).inactivate).toEqual([]);
  });

  it("boundary: listing arriving exactly at block start is untouched", () => {
    const l = listing({ committedBookingCount: 1, departureAt: at(D - 6 * H), arrivalAt: at(D) });
    expect(planBlockCreation(block(), { listings: [l], blocks: [] }, NOW).inactivate).toEqual([]);
  });

  it("boundary: listing departing exactly at block end is untouched", () => {
    const l = listing({ committedBookingCount: 1, departureAt: at(3 * D), arrivalAt: at(3 * D + H) });
    expect(planBlockCreation(block(), { listings: [l], blocks: [] }, NOW).inactivate).toEqual([]);
  });

  it("boundary: listing departing exactly at block start is affected", () => {
    const l = listing({ departureAt: at(D), arrivalAt: at(D + H) });
    expect(planBlockCreation(block(), { listings: [l], blocks: [] }, NOW).inactivate).toHaveLength(1);
  });

  it("rejects overlap with another block of the vehicle, allows back-to-back", () => {
    const existing = block({ id: "X", startAt: at(3 * D), endAt: at(4 * D) });
    expect(() =>
      planBlockCreation(block({ endAt: at(3 * D + 1) }), { listings: [], blocks: [existing] }, NOW),
    ).toThrowError(expect.objectContaining({ code: "VEHICLE_BLOCK_CONFLICT" }));
    expect(() => planBlockCreation(block(), { listings: [], blocks: [existing] }, NOW)).not.toThrow();
  });

  it("a listing spanning two adjacent blocks stays inactive until the later one ends", () => {
    const existing = block({ id: "X", startAt: at(3 * D), endAt: at(4 * D), reason: "MAINTENANCE" });
    const l = listing({ departureAt: at(2 * D), arrivalAt: at(3 * D + H) });
    const plan = planBlockCreation(block(), { listings: [l], blocks: [existing] }, NOW);
    expect(plan.inactivate).toEqual([{ listingId: "L1", inactiveUntil: at(4 * D), inactiveReason: "MAINTENANCE" }]);
  });
});

// ---------------------------------------------------------------------------

describe("resolveEarlyEnd (bitişi şimdiye çekme)", () => {
  it("running block is truncated to now", () => {
    expect(resolveEarlyEnd({ startAt: at(-D), endAt: at(D) }, NOW)).toEqual({ kind: "TRUNCATE", endAt: NOW });
  });

  it("boundary: now === startAt → nothing left, delete", () => {
    expect(resolveEarlyEnd({ startAt: NOW, endAt: at(D) }, NOW)).toEqual({ kind: "DELETE" });
  });

  it("not started yet → delete", () => {
    expect(resolveEarlyEnd({ startAt: at(H), endAt: at(D) }, NOW)).toEqual({ kind: "DELETE" });
  });

  it("boundary: now === endAt → already ended", () => {
    expect(() => resolveEarlyEnd({ startAt: at(-D), endAt: NOW }, NOW)).toThrowError(
      expect.objectContaining({ code: "BLOCK_ALREADY_ENDED" }),
    );
  });

  it("1 ms before the end can still be truncated", () => {
    expect(resolveEarlyEnd({ startAt: at(-D), endAt: at(1) }, NOW)).toEqual({ kind: "TRUNCATE", endAt: NOW });
  });
});

describe("planListingRestoration", () => {
  function inactive(over: Partial<RestorableListing> = {}): RestorableListing {
    return {
      id: "L1",
      status: "INACTIVE",
      departureAt: at(2 * D),
      arrivalAt: at(2 * D + 6 * H),
      inactiveUntil: at(3 * D),
      inactiveReason: "RENTED",
      remaining: { volumeM3: 10, weightKg: 1000 },
      ...over,
    };
  }

  it("block removed → future INACTIVE listing becomes ACTIVE again", () => {
    expect(planListingRestoration([inactive()], [], NOW)).toEqual([
      { listingId: "L1", status: "ACTIVE", inactiveUntil: null, inactiveReason: null },
    ]);
  });

  it("block truncated to now → future listing no longer overlaps and is restored", () => {
    const truncated = block({ startAt: at(-D), endAt: NOW });
    expect(planListingRestoration([inactive()], [truncated], NOW)[0]?.status).toBe("ACTIVE");
  });

  it("listing departing exactly now is not restored (already departed)", () => {
    expect(planListingRestoration([inactive({ departureAt: NOW, arrivalAt: at(H) })], [], NOW)).toEqual([]);
  });

  it("still overlapping another block → stays INACTIVE with refreshed until/reason", () => {
    const other = block({ id: "Y", startAt: at(2 * D + H), endAt: at(5 * D), reason: "MAINTENANCE" });
    expect(planListingRestoration([inactive()], [other], NOW)).toEqual([
      { listingId: "L1", status: "INACTIVE", inactiveUntil: at(5 * D), inactiveReason: "MAINTENANCE" },
    ]);
  });

  it("unchanged INACTIVE state produces no update; non-INACTIVE listings are ignored", () => {
    const same = block({ startAt: at(D), endAt: at(3 * D), reason: "RENTED" });
    expect(planListingRestoration([inactive(), inactive({ id: "A", status: "ACTIVE" })], [same], NOW)).toEqual([]);
  });

  it("restored listing with exhausted capacity becomes FULL", () => {
    const update = planListingRestoration([inactive({ remaining: { volumeM3: 0, weightKg: 0 } })], [], NOW);
    expect(update[0]?.status).toBe("FULL");
  });
});

describe("resolveListingBlockState", () => {
  it("null when no block overlaps", () => {
    expect(resolveListingBlockState(listing({ departureAt: at(5 * D), arrivalAt: at(6 * D) }), [block()])).toBeNull();
  });
});

// ---------------------------------------------------------------------------

describe("assertVehicleScheduleFree (aynı araç aynı anda iki yerde olamaz)", () => {
  const window = { departureAt: at(2 * D), arrivalAt: at(2 * D + 6 * H) };

  it("free calendar passes", () => {
    expect(() => assertVehicleScheduleFree(window, { listings: [], blocks: [] })).not.toThrow();
  });

  it("rejects overlap with an ACTIVE / FULL / INACTIVE listing of the same vehicle", () => {
    for (const status of ["ACTIVE", "FULL", "INACTIVE"] as const) {
      expect(() =>
        assertVehicleScheduleFree(window, { listings: [listing({ status, departureAt: at(2 * D + H) })], blocks: [] }),
      ).toThrowError(expect.objectContaining({ code: "VEHICLE_SCHEDULE_CONFLICT" }));
    }
  });

  it("cancelled / completed listings do not occupy the vehicle", () => {
    for (const status of ["CANCELLED", "COMPLETED"] as const) {
      expect(() => assertVehicleScheduleFree(window, { listings: [listing({ status })], blocks: [] })).not.toThrow();
    }
  });

  it("back-to-back trips are allowed", () => {
    const before = listing({ departureAt: at(D), arrivalAt: window.departureAt });
    const after = listing({ id: "L2", departureAt: window.arrivalAt, arrivalAt: at(3 * D) });
    expect(() => assertVehicleScheduleFree(window, { listings: [before, after], blocks: [] })).not.toThrow();
  });

  it("rejects a window overlapping a block (current or future)", () => {
    expect(() => assertVehicleScheduleFree(window, { listings: [], blocks: [block()] })).toThrowError(
      expect.objectContaining({ code: "VEHICLE_SCHEDULE_CONFLICT", message: expect.stringContaining("Kiralandı") }),
    );
  });

  it("boundary: departing exactly when a block ends is allowed", () => {
    const b = block({ startAt: at(D), endAt: window.departureAt });
    expect(() => assertVehicleScheduleFree(window, { listings: [], blocks: [b] })).not.toThrow();
  });
});

// ---------------------------------------------------------------------------

describe("INACTIVE listings", () => {
  it("are not bookable", () => {
    expect(checkListingBookable({ status: "INACTIVE", departureAt: at(D) }, NOW)).toEqual({
      bookable: false,
      reason: "INACTIVE",
    });
  });

  it("can be cancelled by the carrier but not completed", () => {
    const ctx = { inProgressBookingCount: 0, departureAt: at(-D), now: NOW };
    expect(() => assertManualListingTransition("INACTIVE", "CANCELLED", ctx)).not.toThrow();
    expect(() => assertManualListingTransition("INACTIVE", "COMPLETED", ctx)).toThrow();
  });
});

// ---------------------------------------------------------------------------

describe("occupancy (doluluk oranı)", () => {
  it("1 - remaining / empty per dimension, card shows the larger", () => {
    const o = listingOccupancy({ volumeM3: 20, weightKg: 4000 }, { volumeM3: 15, weightKg: 1000 });
    expect(o.volume).toBeCloseTo(0.25);
    expect(o.weight).toBeCloseTo(0.75);
    expect(o.max).toBeCloseTo(0.75);
    expect(occupancyPercent(o)).toBe(75);
  });

  it("empty listing is 0 %, sold out is 100 %", () => {
    expect(occupancyPercent(listingOccupancy({ volumeM3: 10, weightKg: 100 }, { volumeM3: 10, weightKg: 100 }))).toBe(0);
    expect(occupancyPercent(listingOccupancy({ volumeM3: 10, weightKg: 100 }, { volumeM3: 0, weightKg: 0 }))).toBe(100);
  });

  it("is clamped to [0, 1] and safe for zero capacity", () => {
    const o = listingOccupancy({ volumeM3: 0, weightKg: 100 }, { volumeM3: 0, weightKg: 150 });
    expect(o).toEqual({ volume: 0, weight: 0, max: 0 });
  });

  it("average over completed trips; null for a new carrier", () => {
    expect(averageOccupancy([])).toBeNull();
    expect(averageOccupancy([{ max: 0.5 }, { max: 1 }])).toBeCloseTo(0.75);
  });

  it("completed trip: COMPLETED, or arrived with a delivery", () => {
    expect(isCompletedTrip({ status: "COMPLETED", arrivalAt: at(D), deliveredBookingCount: 0 }, NOW)).toBe(true);
    expect(isCompletedTrip({ status: "FULL", arrivalAt: NOW, deliveredBookingCount: 1 }, NOW)).toBe(true);
    expect(isCompletedTrip({ status: "FULL", arrivalAt: at(1), deliveredBookingCount: 1 }, NOW)).toBe(false);
    expect(isCompletedTrip({ status: "ACTIVE", arrivalAt: at(-D), deliveredBookingCount: 0 }, NOW)).toBe(false);
    expect(isCompletedTrip({ status: "CANCELLED", arrivalAt: at(-D), deliveredBookingCount: 1 }, NOW)).toBe(false);
  });
});
