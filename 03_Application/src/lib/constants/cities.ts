import type { LatLng } from "@/lib/domain/types";

/** Türkiye'nin 81 ili (Türkçe alfabetik) ve il merkezlerinin yaklaşık koordinatları. */
const PROVINCE_COORDINATES = {
  Adana: [37.0, 35.321], Adıyaman: [37.764, 38.276], Afyonkarahisar: [38.757, 30.538], Ağrı: [39.719, 43.051],
  Aksaray: [38.369, 34.037], Amasya: [40.653, 35.833], Ankara: [39.933, 32.86], Antalya: [36.897, 30.713],
  Ardahan: [41.11, 42.702], Artvin: [41.183, 41.821], Aydın: [37.845, 27.84], Balıkesir: [39.648, 27.883],
  Bartın: [41.636, 32.337], Batman: [37.881, 41.135], Bayburt: [40.255, 40.225], Bilecik: [40.142, 29.979],
  Bingöl: [38.885, 40.498], Bitlis: [38.401, 42.108], Bolu: [40.735, 31.606], Burdur: [37.72, 30.29],
  Bursa: [40.183, 29.067], Çanakkale: [40.155, 26.414], Çankırı: [40.601, 33.613], Çorum: [40.55, 34.955],
  Denizli: [37.776, 29.086], Diyarbakır: [37.914, 40.23], Düzce: [40.844, 31.157], Edirne: [41.677, 26.556],
  Elazığ: [38.681, 39.226], Erzincan: [39.75, 39.5], Erzurum: [39.904, 41.268], Eskişehir: [39.777, 30.521],
  Gaziantep: [37.066, 37.383], Giresun: [40.913, 38.39], Gümüşhane: [40.46, 39.481], Hakkari: [37.574, 43.741],
  Hatay: [36.202, 36.16], Iğdır: [39.924, 44.045], Isparta: [37.765, 30.557], İstanbul: [41.008, 28.978],
  İzmir: [38.419, 27.129], Kahramanmaraş: [37.586, 36.937], Karabük: [41.206, 32.62], Karaman: [37.181, 33.215],
  Kars: [40.601, 43.098], Kastamonu: [41.389, 33.783], Kayseri: [38.732, 35.485], Kilis: [36.718, 37.121],
  Kırıkkale: [39.847, 33.515], Kırklareli: [41.735, 27.225], Kırşehir: [39.146, 34.161], Kocaeli: [40.766, 29.917],
  Konya: [37.871, 32.485], Kütahya: [39.424, 29.983], Malatya: [38.355, 38.309], Manisa: [38.619, 27.429],
  Mardin: [37.313, 40.735], Mersin: [36.812, 34.641], Muğla: [37.215, 28.364], Muş: [38.744, 41.506],
  Nevşehir: [38.625, 34.712], Niğde: [37.966, 34.679], Ordu: [40.984, 37.878], Osmaniye: [37.074, 36.247],
  Rize: [41.021, 40.523], Sakarya: [40.757, 30.378], Samsun: [41.287, 36.33], Siirt: [37.933, 41.94],
  Sinop: [42.028, 35.155], Sivas: [39.748, 37.018], Şanlıurfa: [37.159, 38.797], Şırnak: [37.519, 42.461],
  Tekirdağ: [40.978, 27.511], Tokat: [40.314, 36.554], Trabzon: [41.003, 39.717], Tunceli: [39.108, 39.547],
  Uşak: [38.682, 29.408], Van: [38.494, 43.38], Yalova: [40.655, 29.277], Yozgat: [39.818, 34.815],
  Zonguldak: [41.456, 31.799],
} as const satisfies Record<string, readonly [number, number]>;

export type TurkishCity = keyof typeof PROVINCE_COORDINATES;

export const TURKISH_CITIES = Object.keys(PROVINCE_COORDINATES) as [TurkishCity, ...TurkishCity[]];

export function cityLocation(city: TurkishCity): LatLng {
  const [lat, lng] = PROVINCE_COORDINATES[city];
  return { lat, lng };
}

export const isTurkishCity = (value: string): value is TurkishCity => value in PROVINCE_COORDINATES;
