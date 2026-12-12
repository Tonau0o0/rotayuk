import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { IN_PROGRESS_STATUSES } from "@/lib/domain/booking-status";
import { resolveVehicleStatus, type VehicleStatus } from "@/lib/domain/vehicle-availability";
import type { CreateVehicleInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import {
  toVehicleBlockDto,
  toVehicleDto,
  toVehicleStatusDto,
  type VehicleBlockDto,
  type VehicleDto,
  type VehicleStatusDto,
} from "../dto";
import { conflict } from "../errors";
import type { Db } from "./db-types";

export interface VehicleDetailDto extends VehicleDto {
  status: VehicleStatusDto;
  /** Current and upcoming blocks (endAt > now), soonest first; isRunning = already started */
  blocks: (VehicleBlockDto & { isRunning: boolean })[];
}

export async function listVehicles(carrierId: string): Promise<VehicleDto[]> {
  const rows = await prisma.vehicle.findMany({ where: { carrierId }, orderBy: { createdAt: "desc" } });
  return rows.map(toVehicleDto);
}

/**
 * Live status of each vehicle ("Müsait" / "Seferde" / "Kullanım dışı").
 * Only the rows that can matter *now* are loaded.
 */
export async function loadVehicleStatuses(
  db: Db,
  vehicleIds: string[],
  now: Date,
): Promise<Map<string, VehicleStatus>> {
  if (vehicleIds.length === 0) return new Map();
  const listings = await db.capacityListing.findMany({
    where: {
      vehicleId: { in: vehicleIds },
      status: { in: ["ACTIVE", "FULL"] },
      departureAt: { lte: now },
      arrivalAt: { gt: now },
    },
    include: { _count: { select: { bookings: { where: { status: { in: [...IN_PROGRESS_STATUSES] } } } } } },
  });
  const blocks = await db.vehicleBlock.findMany({
    where: { vehicleId: { in: vehicleIds }, startAt: { lte: now }, endAt: { gt: now } },
  });

  return new Map(
    vehicleIds.map((id) => [
      id,
      resolveVehicleStatus(
        {
          listings: listings
            .filter((l) => l.vehicleId === id)
            .map((l) => ({ ...l, committedBookingCount: l._count.bookings })),
          blocks: blocks.filter((b) => b.vehicleId === id),
        },
        now,
      ),
    ]),
  );
}

/** Carrier's own vehicles with photos, live status and current/upcoming blocks. */
export async function listCarrierVehicles(carrierId: string, now = new Date()): Promise<VehicleDetailDto[]> {
  const rows = await prisma.vehicle.findMany({
    where: { carrierId },
    include: {
      photos: true,
      blocks: { where: { endAt: { gt: now } }, orderBy: { startAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  const statuses = await loadVehicleStatuses(
    prisma,
    rows.map((r) => r.id),
    now,
  );
  return rows.map(({ blocks, ...v }) => ({
    ...toVehicleDto(v),
    status: toVehicleStatusDto(statuses.get(v.id) ?? { kind: "AVAILABLE" }),
    blocks: blocks.map((b) => ({ ...toVehicleBlockDto(b), isRunning: b.startAt.getTime() <= now.getTime() })),
  }));
}

export async function createVehicle(actor: Actor, input: CreateVehicleInput): Promise<VehicleDto> {
  try {
    const vehicle = await prisma.vehicle.create({
      data: {
        carrierId: actor.id,
        plate: input.plate,
        type: input.type,
        totalVolumeM3: input.totalVolumeM3,
        maxWeightKg: input.maxWeightKg,
        lengthCm: input.lengthCm ?? null,
        widthCm: input.widthCm ?? null,
        heightCm: input.heightCm ?? null,
      },
    });
    return toVehicleDto(vehicle);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Bu plaka ile kayıtlı bir araç zaten var.");
    }
    throw error;
  }
}
