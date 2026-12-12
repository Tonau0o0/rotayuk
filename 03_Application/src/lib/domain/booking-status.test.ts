import { describe, expect, it } from "vitest";
import {
  assertTransition,
  canActorTransition,
  canTransition,
  capacityEffect,
  isReviewable,
  nextTripStatus,
  type BookingActor,
} from "./booking-status";
import { DomainError } from "./errors";
import { BOOKING_STATUSES, type BookingStatus } from "./types";

describe("canTransition", () => {
  it.each<[BookingStatus, BookingStatus]>([
    ["PENDING", "APPROVED"],
    ["PENDING", "REJECTED"],
    ["PENDING", "CANCELLED"],
    ["APPROVED", "LOADED"],
    ["APPROVED", "CANCELLED"],
    ["LOADED", "IN_TRANSIT"],
    ["IN_TRANSIT", "DELIVERED"],
  ])("allows %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each<[BookingStatus, BookingStatus]>([
    ["PENDING", "LOADED"],
    ["PENDING", "DELIVERED"],
    ["APPROVED", "REJECTED"],
    ["APPROVED", "IN_TRANSIT"],
    ["LOADED", "CANCELLED"],
    ["IN_TRANSIT", "LOADED"],
    ["DELIVERED", "IN_TRANSIT"],
    ["REJECTED", "APPROVED"],
    ["CANCELLED", "PENDING"],
  ])("forbids %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it("terminal statuses have no outgoing transitions", () => {
    for (const to of BOOKING_STATUSES) {
      expect(canTransition("DELIVERED", to)).toBe(false);
      expect(canTransition("REJECTED", to)).toBe(false);
      expect(canTransition("CANCELLED", to)).toBe(false);
    }
  });

  it("no status can transition to itself", () => {
    for (const s of BOOKING_STATUSES) expect(canTransition(s, s)).toBe(false);
  });
});

describe("canActorTransition", () => {
  it.each<[BookingActor, BookingStatus, BookingStatus, boolean]>([
    ["CARRIER", "PENDING", "APPROVED", true],
    ["SHIPPER", "PENDING", "APPROVED", false],
    ["ADMIN", "PENDING", "APPROVED", false],
    ["CARRIER", "PENDING", "REJECTED", true],
    ["SHIPPER", "PENDING", "REJECTED", false],
    ["SYSTEM", "PENDING", "REJECTED", true],
    ["SHIPPER", "PENDING", "CANCELLED", true],
    ["CARRIER", "PENDING", "CANCELLED", false],
    ["SHIPPER", "APPROVED", "CANCELLED", true],
    ["CARRIER", "APPROVED", "CANCELLED", true],
    ["CARRIER", "APPROVED", "LOADED", true],
    ["SHIPPER", "APPROVED", "LOADED", false],
    ["CARRIER", "LOADED", "IN_TRANSIT", true],
    ["CARRIER", "IN_TRANSIT", "DELIVERED", true],
    ["SHIPPER", "IN_TRANSIT", "DELIVERED", false],
  ])("%s: %s → %s = %s", (actor, from, to, expected) => {
    expect(canActorTransition(actor, from, to)).toBe(expected);
  });
});

describe("assertTransition", () => {
  it("throws INVALID_STATUS_TRANSITION for illegal transitions", () => {
    expect(() => assertTransition("CARRIER", "DELIVERED", "LOADED")).toThrowError(
      expect.objectContaining({ code: "INVALID_STATUS_TRANSITION" }),
    );
  });

  it("throws TRANSITION_NOT_ALLOWED_FOR_ACTOR for the wrong actor", () => {
    expect(() => assertTransition("SHIPPER", "PENDING", "APPROVED")).toThrowError(
      expect.objectContaining({ code: "TRANSITION_NOT_ALLOWED_FOR_ACTOR" }),
    );
  });

  it("passes for valid actor + transition", () => {
    expect(() => assertTransition("CARRIER", "PENDING", "APPROVED")).not.toThrow();
  });

  it("throws DomainError instances", () => {
    expect(() => assertTransition("CARRIER", "REJECTED", "APPROVED")).toThrow(DomainError);
  });
});

describe("capacityEffect", () => {
  it("only approval consumes capacity (pending requests do not)", () => {
    expect(capacityEffect("PENDING", "APPROVED")).toBe("CONSUME");
    expect(capacityEffect("PENDING", "REJECTED")).toBe("NONE");
    expect(capacityEffect("PENDING", "CANCELLED")).toBe("NONE");
  });

  it("cancelling an approved booking releases capacity", () => {
    expect(capacityEffect("APPROVED", "CANCELLED")).toBe("RELEASE");
  });

  it("trip progress keeps capacity held", () => {
    expect(capacityEffect("APPROVED", "LOADED")).toBe("NONE");
    expect(capacityEffect("LOADED", "IN_TRANSIT")).toBe("NONE");
    expect(capacityEffect("IN_TRANSIT", "DELIVERED")).toBe("NONE");
  });
});

describe("nextTripStatus / isReviewable", () => {
  it("returns the next carrier step", () => {
    expect(nextTripStatus("APPROVED")).toBe("LOADED");
    expect(nextTripStatus("LOADED")).toBe("IN_TRANSIT");
    expect(nextTripStatus("IN_TRANSIT")).toBe("DELIVERED");
    expect(nextTripStatus("PENDING")).toBeNull();
    expect(nextTripStatus("DELIVERED")).toBeNull();
  });

  it("only delivered bookings are reviewable", () => {
    expect(isReviewable("DELIVERED")).toBe(true);
    expect(isReviewable("IN_TRANSIT")).toBe(false);
  });
});
