import { prisma } from "@/lib/db";
import type { VehicleInput } from "@/lib/validation/schemas";
import { toVehicleDto, type VehicleDto } from "../dto";
import { notFound } from "../errors";

export async function listVehicles(carrierId: string): Promise<VehicleDto[]> {
  const rows = await prisma.vehicle.findMany({ where: { carrierId }, orderBy: { createdAt: "asc" } });
  return rows.map(toVehicleDto);
}

export async function createVehicle(carrierId: string, input: VehicleInput): Promise<VehicleDto> {
  return toVehicleDto(await prisma.vehicle.create({ data: { ...input, carrierId } }));
}

/** Araç bilgisi değişince önceki yönetici doğrulaması geçersizleşir. */
export async function updateVehicle(carrierId: string, id: string, input: VehicleInput): Promise<VehicleDto> {
  const owned = await prisma.vehicle.findFirst({ where: { id, carrierId }, select: { id: true } });
  if (!owned) throw notFound("Araç bulunamadı.");
  return toVehicleDto(await prisma.vehicle.update({ where: { id }, data: { ...input, verificationStatus: "PENDING" } }));
}
