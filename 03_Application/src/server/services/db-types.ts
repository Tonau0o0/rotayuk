import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { notFound } from "../errors";

export type Db = PrismaClient | Prisma.TransactionClient;
export type Tx = Prisma.TransactionClient;

export const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 } as const;

/**
 * Satır kilitleri (SELECT … FOR UPDATE).
 * KİLİT SIRASI: yük ilanı → araç → boş araç ilanı → kullanıcı. Bir işlem en çok bir yük ilanı kilitler.
 */
export async function lockLoad(tx: Tx, loadId: string): Promise<void> {
  const rows = await tx.$queryRaw<unknown[]>`SELECT id FROM "LoadListing" WHERE id = ${loadId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Yük ilanı bulunamadı.");
}

export async function lockVehicle(tx: Tx, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${id} FOR UPDATE`;
}

export async function lockVehicleListing(tx: Tx, id: string): Promise<void> {
  const rows = await tx.$queryRaw<unknown[]>`SELECT id FROM "VehicleListing" WHERE id = ${id} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Boş araç ilanı bulunamadı.");
}

export async function lockUser(tx: Tx, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}
