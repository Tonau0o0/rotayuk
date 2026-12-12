import type { DomainErrorCode } from "./errors";
import type { ShipmentStatus, VerificationStatus } from "./types";

/** CR-02 (A-08, A-11): aracın teklif ve eşleşmede kullanılabilirliği (STP DT-5). */

/** Aracı meşgul eden sevkiyat durumları; teslimden sonra araç boşa çıkar. */
export const ACTIVE_SHIPMENT_STATUSES = ["ESLESTI", "YOLDA"] as const satisfies readonly ShipmentStatus[];

export type VehicleEligibility = { allowed: true } | { allowed: false; code: DomainErrorCode; reason: string };

export function checkVehicleEligibility(input: {
  stage: "OFFER" | "ACCEPT";
  verification: VerificationStatus;
  hasActiveShipment: boolean;
}): VehicleEligibility {
  if (input.verification !== "VERIFIED") {
    return {
      allowed: false,
      code: "VEHICLE_NOT_VERIFIED",
      reason: "Aracın belgeleri yönetici tarafından doğrulanmadığı için araç teklif ve eşleşmede kullanılamaz.",
    };
  }
  // Meşgul araçla teklif verilebilir; eşleşme ancak önceki sevkiyat teslim veya iptal edilince kurulur.
  if (input.stage === "ACCEPT" && input.hasActiveShipment) {
    return {
      allowed: false,
      code: "VEHICLE_IN_USE",
      reason: "Araç devam eden başka bir sevkiyatta; o sevkiyat teslim veya iptal edilmeden bu teklif kabul edilemez.",
    };
  }
  return { allowed: true };
}
