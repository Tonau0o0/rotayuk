import { prisma } from "@/lib/db";
import type { Actor } from "../actor";
import { carrierSummarySelect, toAdminUserDto, toBookingDto, toListingDto, type AdminUserDto, type BookingDto, type ListingDto } from "../dto";
import { badRequest, notFound } from "../errors";

export interface AdminStats {
  users: { carriers: number; shippers: number; inactive: number };
  listings: { active: number; full: number; total: number };
  bookings: { pending: number; inProgress: number; delivered: number; total: number };
}

export async function getAdminStats(): Promise<AdminStats> {
  const [carriers, shippers, inactive, active, full, totalListings, pending, inProgress, delivered, totalBookings] =
    await Promise.all([
      prisma.user.count({ where: { role: "CARRIER" } }),
      prisma.user.count({ where: { role: "SHIPPER" } }),
      prisma.user.count({ where: { isActive: false } }),
      prisma.capacityListing.count({ where: { status: "ACTIVE" } }),
      prisma.capacityListing.count({ where: { status: "FULL" } }),
      prisma.capacityListing.count(),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.count({ where: { status: { in: ["APPROVED", "LOADED", "IN_TRANSIT"] } } }),
      prisma.booking.count({ where: { status: "DELIVERED" } }),
      prisma.booking.count(),
    ]);
  return {
    users: { carriers, shippers, inactive },
    listings: { active, full, total: totalListings },
    bookings: { pending, inProgress, delivered, total: totalBookings },
  };
}

export async function listUsers(): Promise<AdminUserDto[]> {
  const rows = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  return rows.map(toAdminUserDto);
}

export async function listAllListings(): Promise<ListingDto[]> {
  const rows = await prisma.capacityListing.findMany({
    include: {
      carrier: { select: carrierSummarySelect },
      vehicle: { select: { id: true, plate: true, type: true, lengthCm: true, widthCm: true, heightCm: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return rows.map(toListingDto);
}

export async function listRecentBookings(): Promise<BookingDto[]> {
  const rows = await prisma.booking.findMany({
    include: {
      listing: true,
      shipper: { select: { id: true, name: true, phone: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((b) => toBookingDto(b));
}

/** Activates / deactivates an account. Deactivated users cannot log in or call APIs. */
export async function setUserActive(actor: Actor, userId: string, isActive: boolean): Promise<AdminUserDto> {
  if (actor.id === userId) throw badRequest("Kendi hesabınızın durumunu değiştiremezsiniz.");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound("Kullanıcı bulunamadı.");
  if (user.role === "ADMIN") throw badRequest("Yönetici hesapları buradan değiştirilemez.");
  const updated = await prisma.user.update({ where: { id: userId }, data: { isActive } });
  return toAdminUserDto(updated);
}
