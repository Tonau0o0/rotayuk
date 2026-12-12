import type { LoadListing, Vehicle } from "@/generated/prisma/client";
import { checkCompatibility, type Incompatibility } from "@/lib/domain/compatibility";

type Capability = Pick<Vehicle, "bodyType" | "coolingMinC" | "coolingMaxC"> & { maxTonnage: Vehicle["maxTonnage"] | number };

/** BR-02 denetimi; veritabanındaki ondalık alanları alan katmanının sayı türüne çevirir. */
export function incompatibilities(load: LoadListing, vehicle: Capability): Incompatibility[] {
  return checkCompatibility({ ...load, weightTons: Number(load.weightTons) }, { ...vehicle, maxTonnage: Number(vehicle.maxTonnage) });
}
