import { prisma } from "@/lib/db";
import type { RadarReportInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { toVehicleDto } from "../dto";
import { badRequest } from "../errors";
import { notify } from "./notification-service";

type Decision = "VERIFIED" | "REJECTED";

export async function verifyVehicle(id: string, status: Decision) {
  const vehicle = await prisma.vehicle.update({ where: { id }, data: { verificationStatus: status } });
  await notify(prisma, {
    userId: vehicle.carrierId,
    type: "VEHICLE_VERIFICATION",
    message: `${vehicle.plate} plakalı aracınızın belgeleri ${status === "VERIFIED" ? "doğrulandı" : "reddedildi"}.`,
    link: "/carrier/vehicles",
  });
  return toVehicleDto(vehicle);
}

export async function setUserActive(admin: Actor, id: string, isActive: boolean) {
  if (admin.id === id) throw badRequest("Kendi hesabınızı pasifleştiremezsiniz.");
  return prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } });
}

/** Topluluk bildirimi doğrulanana kadar rotalarda gösterilmez. */
export function reportRadar(actor: Actor, input: RadarReportInput) {
  return prisma.radarPoint.create({ data: { ...input, reportedById: actor.id }, select: { id: true, status: true } });
}

export function reviewRadar(id: string, status: Decision) {
  return prisma.radarPoint.update({ where: { id }, data: { status }, select: { id: true, status: true } });
}

export async function getAdminOverview() {
  const [users, vehicles, radarReports] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isActive: true, ratingAvg: true, ratingCount: true },
      orderBy: { createdAt: "asc" },
      take: 200,
    }),
    prisma.vehicle.findMany({ include: { carrier: { select: { name: true } } }, orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }], take: 100 }),
    prisma.radarPoint.findMany({ where: { status: "PENDING" }, include: { reportedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return {
    users,
    vehicles: vehicles.map((v) => ({ ...toVehicleDto(v), carrierName: v.carrier.name })),
    radarReports: radarReports.map((r) => ({
      id: r.id, type: r.type, lat: r.lat, lng: r.lng, description: r.description, reportedBy: r.reportedBy?.name ?? "Sentetik veri",
    })),
  };
}
