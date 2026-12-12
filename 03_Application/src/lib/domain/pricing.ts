import type { Capacity, PriceType } from "./types";

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Estimated price of carrying the given cargo.
 * - PER_M3: unit price × volume
 * - PER_KG: unit price × weight
 * - FIXED:  flat price per booking, independent of cargo size
 */
export function estimatePrice(priceType: PriceType, unitPrice: number, cargo: Capacity): number {
  switch (priceType) {
    case "PER_M3":
      return roundMoney(unitPrice * cargo.volumeM3);
    case "PER_KG":
      return roundMoney(unitPrice * cargo.weightKg);
    case "FIXED":
      return roundMoney(unitPrice);
  }
}
