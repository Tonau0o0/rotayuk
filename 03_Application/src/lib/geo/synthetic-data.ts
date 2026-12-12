import { cityLocation, type TurkishCity } from "@/lib/constants/cities";
import type { LatLng, RadarType } from "@/lib/domain/types";
import { interpolate } from "./geo";

/**
 * Deterministik SENTETİK saha verisi (A-03, A-04): gerçek tesis veya radar konumu içermez.
 * Noktalar ana koridorlardaki il merkezlerini birleştiren doğrular üzerinde üretilir.
 */

const CORRIDORS: readonly (readonly TurkishCity[])[] = [
  ["Edirne", "Kırklareli", "Tekirdağ", "İstanbul", "Kocaeli", "Sakarya", "Düzce", "Bolu", "Ankara"],
  ["İstanbul", "Yalova", "Bursa", "Balıkesir", "Manisa", "İzmir", "Aydın", "Muğla"],
  ["Kocaeli", "Bilecik", "Eskişehir", "Kütahya", "Afyonkarahisar", "Isparta", "Antalya"],
  ["Ankara", "Kırıkkale", "Yozgat", "Sivas", "Erzincan", "Erzurum", "Ağrı", "Iğdır"],
  ["Ankara", "Aksaray", "Niğde", "Adana", "Osmaniye", "Gaziantep", "Şanlıurfa", "Mardin"],
  ["İzmir", "Uşak", "Afyonkarahisar", "Konya", "Aksaray", "Nevşehir", "Kayseri", "Malatya", "Elazığ", "Bingöl", "Muş", "Van"],
  ["Düzce", "Karabük", "Kastamonu", "Sinop", "Samsun", "Ordu", "Giresun", "Trabzon", "Rize", "Artvin"],
  ["Antalya", "Burdur", "Denizli", "Aydın"],
  ["Ankara", "Çankırı", "Çorum", "Samsun"],
  ["Isparta", "Konya", "Karaman", "Mersin", "Adana", "Hatay"],
  ["Ankara", "Eskişehir", "Bursa", "Çanakkale"],
];

const SEGMENTS = CORRIDORS.flatMap((cities) => cities.slice(1).map((to, i) => [cities[i], to] as const));

/** mulberry32: küçük, tohumlanabilir sözde rastgele üreteç (güvenlik amaçlı değildir). */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KM_PER_DEG = 111.2;
const round = (n: number) => Math.round(n * 1e5) / 1e5;

interface CorridorPoint extends LatLng {
  from: TurkishCity;
  to: TurkishCity;
}

function corridorPoints(count: number, seed: number, maxOffsetKm: number): CorridorPoint[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, (_, i) => {
    const [from, to] = SEGMENTS[i % SEGMENTS.length];
    const base = interpolate(cityLocation(from), cityLocation(to), random());
    const offset = () => ((random() * 2 - 1) * maxOffsetKm) / Math.SQRT2 / KM_PER_DEG;
    return { from, to, lat: round(base.lat + offset()), lng: round(base.lng + offset()) };
  });
}

export function syntheticRestStops(count = 500) {
  return corridorPoints(count, 20261212, 5).map(({ from, to, lat, lng }, i) => ({
    name: `${from}–${to} Tır Parkı ${String(i + 1).padStart(3, "0")} (sentetik)`,
    lat,
    lng,
  }));
}

export interface SyntheticRadar extends LatLng {
  id: string;
  type: RadarType;
  speedLimit: number | null;
  description: string;
}

export function syntheticRadars(count: number, seed: number): SyntheticRadar[] {
  return corridorPoints(count, seed, 0.5).map(({ from, to, lat, lng }, i) => {
    const fixed = i % 3 !== 0;
    return {
      id: `R${seed}-${i + 1}`,
      type: fixed ? "FIXED_RADAR" : "CHECKPOINT",
      speedLimit: fixed ? [80, 90, 110][i % 3] : null,
      description: `${from}–${to} ${fixed ? "sabit radar" : "denetim noktası"} (sentetik)`,
      lat,
      lng,
    };
  });
}
