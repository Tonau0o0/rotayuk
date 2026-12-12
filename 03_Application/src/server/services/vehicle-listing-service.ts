import { DomainError } from "@/lib/domain/errors";
import { prisma } from "@/lib/db";
import type { ListingFilter, VehicleListingInput } from "@/lib/validation/schemas";
import { toVehicleListingDto, userSummarySelect, type VehicleListingDto } from "../dto";
import { notFound } from "../errors";
import { PAGE_SIZE, toPage, vehicleListingWhere, type Page } from "./listing-filter";
import { rejectListingRequests } from "./offer-service";

const include = { vehicle: true, carrier: { select: userSummarySelect } } as const;

export async function createVehicleListing(carrierId: string, input: VehicleListingInput): Promise<VehicleListingDto> {
  const vehicle = await prisma.vehicle.findFirst({ where: { id: input.vehicleId, carrierId }, select: { id: true } });
  if (!vehicle) throw notFound("Araç bulunamadı.");
  return toVehicleListingDto(await prisma.vehicleListing.create({ data: { ...input, carrierId }, include }));
}

export async function cancelVehicleListing(carrierId: string, id: string): Promise<void> {
  const owned = await prisma.vehicleListing.findFirst({ where: { id, carrierId }, select: { id: true } });
  if (!owned) throw notFound("Boş araç ilanı bulunamadı.");
  const { count } = await prisma.vehicleListing.updateMany({ where: { id, status: "ACTIVE" }, data: { status: "CANCELLED" } });
  if (count === 0) throw new DomainError("LISTING_NOT_AVAILABLE", "İlan yayında değil.");
  await rejectListingRequests(id);
}

export async function searchVehicleListings(filter: ListingFilter, now = new Date()): Promise<Page<VehicleListingDto>> {
  const where = vehicleListingWhere(filter, now);
  const [rows, total] = await Promise.all([
    prisma.vehicleListing.findMany({
      where,
      include,
      orderBy: [{ availableFrom: "asc" }, { id: "asc" }],
      skip: (filter.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.vehicleListing.count({ where }),
  ]);
  return toPage(rows.map(toVehicleListingDto), total, filter.page);
}

export async function getVehicleListing(id: string): Promise<VehicleListingDto> {
  const row = await prisma.vehicleListing.findUnique({ where: { id }, include });
  if (!row) throw notFound("Boş araç ilanı bulunamadı.");
  return toVehicleListingDto(row);
}

export async function listOwnVehicleListings(carrierId: string): Promise<VehicleListingDto[]> {
  const rows = await prisma.vehicleListing.findMany({ where: { carrierId }, include, orderBy: { createdAt: "desc" }, take: 100 });
  return rows.map(toVehicleListingDto);
}
