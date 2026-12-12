import { describe, expect, it } from "vitest";
import { nearbyAlerts, radarsOnRoute } from "@/lib/domain/radar";
import { planBreaks, type PlannableRoute } from "@/lib/domain/route-planner";
import type { LatLng } from "@/lib/domain/types";
import { decimate, distanceToPathKm, haversineKm, pointAlong } from "@/lib/geo/geo";

/** Meridyen boyunca 1 km'nin enlem derecesi karşılığı (haversine ile aynı küre yarıçapı). */
const DEG_PER_KM = 180 / (Math.PI * 6371);
const north = (from: LatLng, km: number): LatLng => ({ lat: from.lat + km * DEG_PER_KM, lng: from.lng });
const origin: LatLng = { lat: 36, lng: 32 };

/** Kuzeye giden düz rota; hız 70 km/sa. */
function straightRoute(distanceKm: number, speed = 70): PlannableRoute {
  return { path: [origin, north(origin, distanceKm / 2), north(origin, distanceKm)], distanceKm, drivingMinutes: (distanceKm / speed) * 60 };
}
const stopAt = (km: number, id = `s${km}`) => ({ id, name: `Tesis ${id}`, ...north(origin, km) });

describe("TC-U-11 FR-07 mola yerleşimi", () => {
  it("800 km, 4,0 saat: 4. ve 8. sürüş saatinde iki mola", () => {
    const plan = planBreaks(straightRoute(800), 4, [stopAt(279), stopAt(562), stopAt(700)]);
    expect(plan.breaks.map((b) => b.atDrivingMinutes)).toEqual([240, 480]);
    expect(plan.breaks.map((b) => b.stop?.id)).toEqual(["s279", "s562"]);
    expect(plan.breaks.every((b) => b.durationMinutes >= 45 && b.warning === null)).toBe(true);
    expect(plan.breakMinutes).toBe(90);
    expect(plan.totalMinutes).toBeCloseTo((800 / 70) * 60 + 90, 6);
    expect(haversineKm(plan.breaks[0].point, north(origin, 280))).toBeLessThan(0.01);
  });
  it.each([
    ["varış moladan önce", 279, 0],
    ["varış tam mola noktasında", 280, 0],
    ["varış moladan sonra", 281, 1],
  ])("%s (%s km) → %s mola", (_, km, count) => {
    expect(planBreaks(straightRoute(km), 4, [stopAt(280)]).breaks).toHaveLength(count);
  });
  it("kesintisiz sürüş hiçbir aralıkta seçilen mola aralığını aşmaz", () => {
    const route = straightRoute(1500);
    for (const interval of [1, 2.5, 4.5]) {
      const marks = [0, ...planBreaks(route, interval, []).breaks.map((b) => b.atDrivingMinutes), route.drivingMinutes];
      marks.slice(1).forEach((m, i) => expect(m - marks[i]).toBeLessThanOrEqual(interval * 60 + 1e-6));
    }
  });
});

describe("TC-U-12 FR-07 konaklama noktası 15 km sınırı (BVA)", () => {
  // Mola noktası 280. km; tesis güzergâhın 14,9 / 15,0 / 15,1 km gerisinde.
  it.each([[14.9, false], [15.0, false], [15.1, true]])("%s km → uyarı %s", (distance, warned) => {
    const [first] = planBreaks(straightRoute(400), 4, [stopAt(280 - distance, "x"), stopAt(10, "uzak")]).breaks;
    expect(first.stop?.id).toBe("x");
    expect(first.distanceKm).toBeCloseTo(distance, 5);
    expect(first.warning !== null).toBe(warned);
    if (warned) expect(first.warning).toContain("15 km dışında");
  });
  it("E2: hiç tesis yoksa çökmez, uyarı verir", () => {
    const [first] = planBreaks(straightRoute(400), 4, []).breaks;
    expect(first).toMatchObject({ stop: null, distanceKm: null, warning: "Uygun konaklama noktası bulunamadı." });
  });
});

describe("TC-U-20 FR-08 2 km yaklaşma uyarısı (BVA)", () => {
  const radar = (km: number) => ({ id: `r${km}`, ...north(origin, km) });
  it.each([[1.9, 1], [2.0, 1], [2.1, 0]])("%s km → %s uyarı", (km, count) => {
    expect(nearbyAlerts(origin, [radar(km)], 2.0)).toHaveLength(count);
  });
  it("boş liste uyarı üretmez; uyarılar yakından uzağa sıralanır", () => {
    expect(nearbyAlerts(origin, [])).toEqual([]);
    expect(nearbyAlerts(origin, [radar(1.5), radar(0.5)]).map((a) => a.radar.id)).toEqual(["r0.5", "r1.5"]);
  });
  it("yalnız rotaya ≤ 1 km noktalar işaretlenir", () => {
    const { path } = straightRoute(100);
    const east = (km: number) => {
      const p = north(origin, 50);
      return { id: `e${km}`, lat: p.lat, lng: p.lng + (km * DEG_PER_KM) / Math.cos((p.lat * Math.PI) / 180) };
    };
    expect(radarsOnRoute(path, [east(0), east(0.99), east(1.01), east(5)]).map((r) => r.id)).toEqual(["e0", "e0.99"]);
  });
});

describe("Yardımcı geometri fonksiyonları", () => {
  const path = [origin, north(origin, 10), north(origin, 40)];
  it("pointAlong uçlarda ve ortada doğru nokta verir", () => {
    expect(pointAlong(path, 0)).toEqual(path[0]);
    expect(haversineKm(pointAlong(path, 0.5), north(origin, 20))).toBeLessThan(0.001);
    expect(haversineKm(pointAlong(path, 1), path[2])).toBeLessThan(0.001);
    expect(pointAlong([origin], 0.5)).toEqual(origin);
  });
  it("tek noktalı güzergâha uzaklık ve seyreltme", () => {
    expect(distanceToPathKm(north(origin, 3), [origin])).toBeCloseTo(3, 6);
    const long = Array.from({ length: 101 }, (_, i) => north(origin, i));
    expect(decimate(long, 11)).toHaveLength(11);
    expect(decimate(long, 11).at(-1)).toEqual(long[100]);
    expect(decimate(path, 11)).toEqual(path);
  });
});
