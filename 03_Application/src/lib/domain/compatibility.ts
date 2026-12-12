import type { BodyType } from "./types";

/** BR-02: yük–araç uyumluluğu (STP DT-1). */

export interface LoadRequirements {
  weightTons: number;
  requiredBodyType: BodyType | null;
  requiresColdChain: boolean;
  requiredTempC: number | null;
  requiresAdr: boolean;
}

export interface VehicleCapability {
  bodyType: BodyType;
  maxTonnage: number;
  coolingMinC: number | null;
  coolingMaxC: number | null;
}

export type IncompatibilityCode =
  | "TONNAGE_EXCEEDED"
  | "COLD_CHAIN_REQUIRED"
  | "TEMPERATURE_OUT_OF_RANGE"
  | "ADR_REQUIRED"
  | "BODY_TYPE_MISMATCH";

export interface Incompatibility {
  code: IncompatibilityCode;
  message: string;
}

const tons = (n: number) => `${n.toLocaleString("tr-TR")} ton`;

function checkColdChain(load: LoadRequirements, vehicle: VehicleCapability): Incompatibility | null {
  if (!load.requiresColdChain) return null;
  if (vehicle.bodyType !== "FRIGORIFIK" || vehicle.coolingMinC === null || vehicle.coolingMaxC === null) {
    return { code: "COLD_CHAIN_REQUIRED", message: "Yük soğuk zincir gerektiriyor; araç frigorifik değil." };
  }
  const t = load.requiredTempC;
  if (t !== null && (t < vehicle.coolingMinC || t > vehicle.coolingMaxC)) {
    return {
      code: "TEMPERATURE_OUT_OF_RANGE",
      message: `İstenen sıcaklık (${t} °C) aracın soğutma aralığı (${vehicle.coolingMinC}..${vehicle.coolingMaxC} °C) dışında.`,
    };
  }
  return null;
}

/** İhlallerin tümünü döndürür; boş dizi uyumlu demektir. */
export function checkCompatibility(load: LoadRequirements, vehicle: VehicleCapability): Incompatibility[] {
  const issues: Incompatibility[] = [];
  if (load.weightTons > vehicle.maxTonnage) {
    issues.push({
      code: "TONNAGE_EXCEEDED",
      message: `Yük ağırlığı (${tons(load.weightTons)}) aracın azami tonajını (${tons(vehicle.maxTonnage)}) aşıyor.`,
    });
  }
  const cold = checkColdChain(load, vehicle);
  if (cold) issues.push(cold);
  const adrMissing = load.requiresAdr && vehicle.bodyType !== "ADR";
  if (adrMissing) {
    issues.push({ code: "ADR_REQUIRED", message: "Yük ADR (tehlikeli madde) uygunluğu gerektiriyor; araç ADR kasalı değil." });
  }
  // Soğuk zincir / ADR ihlali kasa uyumsuzluğunu zaten açıklıyorsa ikinci kez raporlanmaz.
  const explained = adrMissing || cold?.code === "COLD_CHAIN_REQUIRED";
  if (load.requiredBodyType && load.requiredBodyType !== vehicle.bodyType && !explained) {
    issues.push({ code: "BODY_TYPE_MISMATCH", message: "Aracın kasa tipi ilanda istenen kasa tipiyle eşleşmiyor." });
  }
  return issues;
}
