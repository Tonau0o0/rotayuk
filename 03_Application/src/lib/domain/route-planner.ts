import { haversineKm, pointAlong, withinKm } from "@/lib/geo/geo";
import { LIMITS, type LatLng } from "./types";

/** FR-07 / BR-01: mola yerleşimi. Sürüş süresi güzergâh boyunca mesafeyle orantılı kabul edilir. */

export interface PlannableRoute {
  path: readonly LatLng[];
  distanceKm: number;
  drivingMinutes: number;
}

export interface RestStop extends LatLng {
  id: string;
  name: string;
}

export interface PlannedBreak<S extends RestStop = RestStop> {
  index: number;
  /** Molaya kadar kümülatif sürüş süresi */
  atDrivingMinutes: number;
  point: LatLng;
  stop: S | null;
  distanceKm: number | null;
  durationMinutes: number;
  warning: string | null;
}

export interface BreakPlan<S extends RestStop = RestStop> {
  breaks: PlannedBreak<S>[];
  breakMinutes: number;
  totalMinutes: number;
}

function nearest<S extends RestStop>(point: LatLng, stops: readonly S[]): { stop: S; distanceKm: number } | null {
  let best: { stop: S; distanceKm: number } | null = null;
  for (const stop of stops) {
    const distanceKm = haversineKm(point, stop);
    if (!best || distanceKm < best.distanceKm) best = { stop, distanceKm };
  }
  return best;
}

function stopWarning(distanceKm: number | null): string | null {
  if (distanceKm === null) return "Uygun konaklama noktası bulunamadı.";
  if (withinKm(distanceKm, LIMITS.restStopRadiusKm)) return null;
  return `En yakın tesis 15 km dışında (${distanceKm.toFixed(1).replace(".", ",")} km).`;
}

export function planBreaks<S extends RestStop>(route: PlannableRoute, intervalH: number, stops: readonly S[]): BreakPlan<S> {
  const intervalMin = intervalH * 60;
  const breaks: PlannedBreak<S>[] = [];
  // Varış, mola noktasından önce veya tam mola noktasındaysa mola eklenmez.
  for (let k = 1; k * intervalMin < route.drivingMinutes - 1e-6; k++) {
    const atDrivingMinutes = k * intervalMin;
    const point = pointAlong(route.path, atDrivingMinutes / route.drivingMinutes);
    const found = nearest(point, stops);
    const distanceKm = found?.distanceKm ?? null;
    breaks.push({
      index: k,
      atDrivingMinutes,
      point,
      stop: found?.stop ?? null,
      distanceKm,
      durationMinutes: LIMITS.breakMinutes,
      warning: stopWarning(distanceKm),
    });
  }
  const breakMinutes = breaks.reduce((sum, b) => sum + b.durationMinutes, 0);
  return { breaks, breakMinutes, totalMinutes: route.drivingMinutes + breakMinutes };
}
