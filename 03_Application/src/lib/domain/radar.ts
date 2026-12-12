import { distanceToPathKm, haversineKm, withinKm } from "@/lib/geo/geo";
import { LIMITS, type LatLng, type RadarType } from "./types";

/** FR-08: radar/çevirme noktalarının rotaya eşlenmesi ve yaklaşma uyarısı. */

export interface RadarMarker extends LatLng {
  id: string;
  type: RadarType;
  description: string | null;
  speedLimit: number | null;
}

export const FALLBACK_RADAR_WARNING = "Canlı trafik verisi geçici olarak alınamadı, yerel veriler gösteriliyor";
export const COMMUNITY_RADAR_WARNING = "Topluluk radar bildirimleri geçici olarak alınamadı, yalnız harici radar verisi gösteriliyor";

/** Rotaya en fazla 1 km uzaklıktaki noktalar. */
export function radarsOnRoute<R extends LatLng>(path: readonly LatLng[], radars: readonly R[]): R[] {
  const limit = LIMITS.radarRouteRadiusKm;
  return radars.filter((r) => withinKm(distanceToPathKm(r, path, limit), limit));
}

export function nearbyAlerts<R extends LatLng>(
  position: LatLng,
  radars: readonly R[],
  radiusKm: number = LIMITS.radarAlertKm,
): { radar: R; distanceKm: number }[] {
  return radars
    .map((radar) => ({ radar, distanceKm: haversineKm(position, radar) }))
    .filter((a) => withinKm(a.distanceKm, radiusKm))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
