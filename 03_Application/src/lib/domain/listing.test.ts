import { describe, expect, it } from "vitest";
import {
  assertCargoTypeAccepted,
  assertListingBookable,
  assertManualListingTransition,
  assertValidNewListing,
  checkListingBookable,
  isCargoTypeAccepted,
} from "./listing";
import { estimatePrice } from "./pricing";
import { addRatingToAverage, resolveReviewTarget } from "./review";

const now = new Date("2026-12-10T12:00:00+03:00");
const future = new Date("2026-12-12T09:00:00+03:00");
const past = new Date("2026-12-09T09:00:00+03:00");

describe("checkListingBookable", () => {
  it("ACTIVE future listing is bookable", () => {
    expect(checkListingBookable({ status: "ACTIVE", departureAt: future }, now)).toEqual({ bookable: true });
  });

  it("past-dated listing is never bookable", () => {
    expect(checkListingBookable({ status: "ACTIVE", departureAt: past }, now)).toEqual({
      bookable: false,
      reason: "DEPARTED",
    });
    expect(() => assertListingBookable({ status: "ACTIVE", departureAt: past }, now)).toThrowError(
      expect.objectContaining({ code: "LISTING_DEPARTED" }),
    );
  });

  it("departure exactly now is not bookable", () => {
    expect(checkListingBookable({ status: "ACTIVE", departureAt: now }, now).bookable).toBe(false);
  });

  it.each(["FULL", "CANCELLED", "COMPLETED"] as const)("%s listing is not bookable", (status) => {
    expect(() => assertListingBookable({ status, departureAt: future }, now)).toThrowError(
      expect.objectContaining({ code: "LISTING_NOT_BOOKABLE" }),
    );
  });
});

describe("cargo type acceptance", () => {
  it("empty list accepts everything", () => {
    expect(isCargoTypeAccepted([], "FOOD")).toBe(true);
  });

  it("restricts to listed types", () => {
    expect(isCargoTypeAccepted(["PALLET", "PARCEL"], "PALLET")).toBe(true);
    expect(() => assertCargoTypeAccepted(["PALLET"], "FURNITURE")).toThrowError(
      expect.objectContaining({ code: "CARGO_TYPE_NOT_ACCEPTED" }),
    );
  });
});

describe("assertValidNewListing", () => {
  const vehicle = { volumeM3: 20, weightKg: 5000 };
  const arrival = new Date(future.getTime() + 6 * 60 * 60 * 1000);

  it("accepts a valid listing", () => {
    expect(() =>
      assertValidNewListing(
        { departureAt: future, arrivalAt: arrival, empty: { volumeM3: 8, weightKg: 2000 } },
        vehicle,
        now,
      ),
    ).not.toThrow();
  });

  it("rejects past departure", () => {
    expect(() =>
      assertValidNewListing({ departureAt: past, arrivalAt: future, empty: { volumeM3: 1, weightKg: 1 } }, vehicle, now),
    ).toThrowError(expect.objectContaining({ code: "LISTING_DEPARTED" }));
  });

  it("rejects arrival before departure", () => {
    expect(() =>
      assertValidNewListing(
        { departureAt: arrival, arrivalAt: future, empty: { volumeM3: 1, weightKg: 1 } },
        vehicle,
        now,
      ),
    ).toThrow();
  });

  it("rejects empty capacity larger than the vehicle (either dimension)", () => {
    expect(() =>
      assertValidNewListing(
        { departureAt: future, arrivalAt: arrival, empty: { volumeM3: 21, weightKg: 100 } },
        vehicle,
        now,
      ),
    ).toThrow();
    expect(() =>
      assertValidNewListing(
        { departureAt: future, arrivalAt: arrival, empty: { volumeM3: 1, weightKg: 5001 } },
        vehicle,
        now,
      ),
    ).toThrow();
  });
});

describe("assertManualListingTransition", () => {
  it("cannot cancel with in-progress bookings", () => {
    expect(() =>
      assertManualListingTransition("ACTIVE", "CANCELLED", { inProgressBookingCount: 1, departureAt: future, now }),
    ).toThrowError(expect.objectContaining({ code: "LISTING_HAS_ACTIVE_BOOKINGS" }));
  });

  it("can cancel a FULL listing without in-progress bookings", () => {
    expect(() =>
      assertManualListingTransition("FULL", "CANCELLED", { inProgressBookingCount: 0, departureAt: future, now }),
    ).not.toThrow();
  });

  it("cannot complete before departure", () => {
    expect(() =>
      assertManualListingTransition("ACTIVE", "COMPLETED", { inProgressBookingCount: 0, departureAt: future, now }),
    ).toThrow();
  });

  it("can complete after departure", () => {
    expect(() =>
      assertManualListingTransition("FULL", "COMPLETED", { inProgressBookingCount: 2, departureAt: past, now }),
    ).not.toThrow();
  });

  it("terminal listings cannot change", () => {
    expect(() =>
      assertManualListingTransition("CANCELLED", "COMPLETED", { inProgressBookingCount: 0, departureAt: past, now }),
    ).toThrow();
  });
});

describe("estimatePrice", () => {
  const cargo = { volumeM3: 2.5, weightKg: 400 };
  it("PER_M3", () => expect(estimatePrice("PER_M3", 450, cargo)).toBe(1125));
  it("PER_KG", () => expect(estimatePrice("PER_KG", 1.75, cargo)).toBe(700));
  it("FIXED", () => expect(estimatePrice("FIXED", 3000, cargo)).toBe(3000));
});

describe("reviews", () => {
  const ctx = { bookingStatus: "DELIVERED" as const, shipperId: "s1", carrierId: "c1" };

  it("shipper reviews the carrier", () => {
    expect(resolveReviewTarget({ ...ctx, authorId: "s1" })).toBe("c1");
  });

  it("carrier can NOT review the shipper (one-way reviews)", () => {
    expect(() => resolveReviewTarget({ ...ctx, authorId: "c1" })).toThrowError(
      expect.objectContaining({ code: "REVIEW_NOT_ALLOWED" }),
    );
  });

  it("nobody can review themselves", () => {
    expect(() =>
      resolveReviewTarget({ bookingStatus: "DELIVERED", shipperId: "u1", carrierId: "u1", authorId: "u1" }),
    ).toThrowError(expect.objectContaining({ code: "SELF_REVIEW_NOT_ALLOWED" }));
  });

  it("outsiders cannot review", () => {
    expect(() => resolveReviewTarget({ ...ctx, authorId: "x" })).toThrowError(
      expect.objectContaining({ code: "REVIEW_NOT_ALLOWED" }),
    );
  });

  it("only delivered bookings", () => {
    expect(() => resolveReviewTarget({ ...ctx, bookingStatus: "IN_TRANSIT", authorId: "s1" })).toThrowError(
      expect.objectContaining({ code: "BOOKING_NOT_REVIEWABLE" }),
    );
  });

  it("incremental average", () => {
    expect(addRatingToAverage(0, 0, 4)).toEqual({ ratingAvg: 4, ratingCount: 1 });
    expect(addRatingToAverage(4, 1, 5)).toEqual({ ratingAvg: 4.5, ratingCount: 2 });
    expect(addRatingToAverage(4.5, 2, 3)).toEqual({ ratingAvg: 4, ratingCount: 3 });
  });
});
