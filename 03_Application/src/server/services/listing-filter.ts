import type { Prisma } from "@/generated/prisma/client";
import type { ListingFilter } from "@/lib/validation/schemas";

/** FR-05 filtrelerinin Prisma koşullarına çevrilmesi. Tüm değerler parametreli sorguya gider. */

export const PAGE_SIZE = 20;

/** Takvim günü Türkiye saatine (UTC+3) göre yorumlanır. */
const dayStart = (day: string) => new Date(`${day}T00:00:00+03:00`);
const dayEnd = (day: string) => new Date(`${day}T23:59:59.999+03:00`);
const later = (a: Date, b: Date) => (a > b ? a : b);

const tonnageRange = (f: ListingFilter) =>
  f.minTon === undefined && f.maxTon === undefined ? undefined : { gte: f.minTon, lte: f.maxTon };
const ratingAtLeast = (f: ListingFilter) => (f.minRating === undefined ? undefined : { ratingAvg: { gte: f.minRating } });

export function loadWhere(f: ListingFilter, now: Date): Prisma.LoadListingWhereInput {
  return {
    status: { in: ["ILAN_ACIK", "TEKLIF_BEKLIYOR"] },
    originCity: f.from,
    destinationCity: f.to,
    requiredBodyType: f.bodyType,
    requiresColdChain: f.coldChain || undefined,
    requiresAdr: f.adr || undefined,
    weightTons: tonnageRange(f),
    loadingAt: { gte: f.dateFrom ? later(dayStart(f.dateFrom), now) : now, lte: f.dateTo ? dayEnd(f.dateTo) : undefined },
    shipper: ratingAtLeast(f),
  };
}

/** Tarih aralığı, aracın müsaitlik aralığıyla kesişen ilanları seçer. */
export function vehicleListingWhere(f: ListingFilter, now: Date): Prisma.VehicleListingWhereInput {
  const bodyTypes = [f.bodyType, f.coldChain ? ("FRIGORIFIK" as const) : undefined, f.adr ? ("ADR" as const) : undefined];
  return {
    status: "ACTIVE",
    originCity: f.from,
    destinationCity: f.to,
    availableTo: { gte: f.dateFrom ? later(dayStart(f.dateFrom), now) : now },
    availableFrom: f.dateTo ? { lte: dayEnd(f.dateTo) } : undefined,
    vehicle: {
      maxTonnage: tonnageRange(f),
      AND: bodyTypes.filter((b) => b !== undefined).map((bodyType) => ({ bodyType })),
    },
    carrier: ratingAtLeast(f),
  };
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageCount: number;
}

export const toPage = <T>(items: T[], total: number, page: number): Page<T> => ({
  items,
  total,
  page,
  pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
});
