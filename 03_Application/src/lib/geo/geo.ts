import type { LatLng } from "@/lib/domain/types";

const EARTH_RADIUS_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;
/** Kayan nokta gürültüsünün sınır değerlerini (2,0 km, 15,0 km) bozmaması için tolerans: 1 mm. */
export const DISTANCE_EPSILON_KM = 1e-6;

export function haversineKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const withinKm = (distanceKm: number, limitKm: number) => distanceKm <= limitKm + DISTANCE_EPSILON_KM;

export const interpolate = (a: LatLng, b: LatLng, t: number): LatLng => ({
  lat: a.lat + (b.lat - a.lat) * t,
  lng: a.lng + (b.lng - a.lng) * t,
});

/** Noktanın [a, b] doğru parçasına uzaklığı (kısa parçalar için eş dikdörtgen izdüşüm). */
export function distanceToSegmentKm(p: LatLng, a: LatLng, b: LatLng): number {
  const kx = Math.cos(rad(p.lat));
  const ax = (a.lng - p.lng) * kx;
  const ay = a.lat - p.lat;
  const dx = (b.lng - a.lng) * kx;
  const dy = b.lat - a.lat;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSq));
  return haversineKm(p, interpolate(a, b, t));
}

/** Noktanın güzergâha uzaklığı; `limitKm` altına inince erken çıkar. */
export function distanceToPathKm(p: LatLng, path: readonly LatLng[], limitKm = 0): number {
  if (path.length === 1) return haversineKm(p, path[0]);
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    best = Math.min(best, distanceToSegmentKm(p, path[i - 1], path[i]));
    if (best <= limitKm) break;
  }
  return best;
}

/** Güzergâhın `fraction` (0–1) oranındaki noktası; oran mesafeye göredir. */
export function pointAlong(path: readonly LatLng[], fraction: number): LatLng {
  const lengths = path.slice(1).map((p, i) => haversineKm(path[i], p));
  const total = lengths.reduce((s, l) => s + l, 0);
  let remaining = Math.max(0, Math.min(1, fraction)) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] && lengths[i] > 0) return interpolate(path[i], path[i + 1], remaining / lengths[i]);
    remaining -= lengths[i];
  }
  return path[path.length - 1];
}

/** Harita gösterimi için nokta sayısını sınırlar; ilk ve son nokta korunur. */
export function decimate(path: readonly LatLng[], maxPoints: number): LatLng[] {
  if (path.length <= maxPoints) return [...path];
  const step = (path.length - 1) / (maxPoints - 1);
  return Array.from({ length: maxPoints }, (_, i) => path[Math.round(i * step)]);
}
