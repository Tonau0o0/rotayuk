import { describe, expect, it } from "vitest";
import { formatUntil, numberDativeSuffix } from "./format";

describe("formatUntil (Turkish dative)", () => {
  it("date only: '20 Ara'ya kadar'", () => {
    expect(formatUntil("2026-12-20T09:00:00Z")).toBe("20 Ara'ya");
    expect(formatUntil("2026-04-03T09:00:00Z")).toBe("3 Nis'e");
    expect(formatUntil("2026-10-03T09:00:00Z")).toBe("3 Eki'ye");
  });

  it("with time follows the minutes, or the hour on the full hour (Europe/Istanbul)", () => {
    expect(formatUntil("2026-12-16T15:00:00Z", { withTime: true })).toBe("16 Ara 18:00'e");
    expect(formatUntil("2026-12-16T15:30:00Z", { withTime: true })).toBe("16 Ara 18:30'a");
    expect(formatUntil("2026-12-16T17:00:00Z", { withTime: true })).toBe("16 Ara 20:00'ye");
    expect(formatUntil("2026-12-16T06:45:00Z", { withTime: true })).toBe("16 Ara 09:45'e");
  });

  it("number suffixes", () => {
    expect([1, 2, 3, 6, 9, 10, 20, 30, 40, 50, 0].map(numberDativeSuffix)).toEqual([
      "'e", "'ye", "'e", "'ya", "'a", "'a", "'ye", "'a", "'a", "'ye", "'a",
    ]);
  });
});
