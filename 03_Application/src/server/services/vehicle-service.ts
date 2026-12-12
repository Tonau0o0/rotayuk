import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/domain/errors";
import { ACTIVE_SHIPMENT_STATUSES } from "@/lib/domain/vehicle-eligibility";
import type { VehicleInput } from "@/lib/validation/schemas";
import { toVehicleDto, type VehicleDto } from "../dto";
import { notFound } from "../errors";
import { incompatibilities } from "./compatibility";
import { lockVehicle, TX_OPTIONS, type Tx } from "./db-types";

export async function listVehicles(carrierId: string): Promise<VehicleDto[]> {
  const rows = await prisma.vehicle.findMany({ where: { carrierId }, orderBy: { createdAt: "asc" } });
  return rows.map(toVehicleDto);
}

export async function createVehicle(carrierId: string, input: VehicleInput): Promise<VehicleDto> {
  return toVehicleDto(await prisma.vehicle.create({ data: { ...input, carrierId } }));
}

/** BR-02 eşleşmeden sonra da geçerlidir: aktif sevkiyatın yükünü taşıyamayacak değişiklik reddedilir (BUG-02). */
async function assertStillFits(tx: Tx, vehicleId: string, input: VehicleInput): Promise<void> {
  const active = await tx.shipment.findMany({
    where: { vehicleId, load: { status: { in: [...ACTIVE_SHIPMENT_STATUSES] } } },
    select: { load: true },
  });
  const blocking = active.find(({ load }) => incompatibilities(load, input).length > 0);
  if (!blocking) return;
  const reasons = incompatibilities(blocking.load, input).map((r) => r.message).join(" ");
  throw new DomainError("VEHICLE_IN_USE", `Araç #${blocking.load.listingNo} numaralı aktif sevkiyatta; bu değişiklik yükle uyumsuz. ${reasons}`);
}

/** Araç bilgisi değişince önceki yönetici doğrulaması geçersizleşir. */
export async function updateVehicle(carrierId: string, id: string, input: VehicleInput): Promise<VehicleDto> {
  return prisma.$transaction(async (tx) => {
    await lockVehicle(tx, id);
    const owned = await tx.vehicle.findFirst({ where: { id, carrierId }, select: { id: true } });
    if (!owned) throw notFound("Araç bulunamadı.");
    await assertStillFits(tx, id, input);
    return toVehicleDto(await tx.vehicle.update({ where: { id }, data: { ...input, verificationStatus: "PENDING" } }));
  }, TX_OPTIONS);
}
