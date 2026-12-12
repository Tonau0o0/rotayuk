import { notFound } from "../errors";
import type { Tx } from "./db-types";

/**
 * Pessimistic row locks (SELECT ... FOR UPDATE).
 *
 * LOCK ORDER (deadlock prevention), always top-down:
 *   1. vehicle            (calendar changes: new listing, vehicle blocks, photos)
 *   2. listing(s)         (one listing, or all open listings of ONE vehicle in id order)
 *   3. booking(s)
 *   4. user               (rating aggregate)
 * A transaction never locks a vehicle after a listing, nor a listing after a booking.
 */

export async function lockVehicle(tx: Tx, vehicleId: string): Promise<{ id: string; carrierId: string }> {
  const rows = await tx.$queryRaw<{ id: string; carrierId: string }[]>`
    SELECT id, "carrierId" FROM "Vehicle" WHERE id = ${vehicleId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Araç bulunamadı.");
  return rows[0];
}

/** Locks every open (ACTIVE / FULL / INACTIVE) listing of one vehicle, in id order. */
export async function lockOpenVehicleListings(tx: Tx, vehicleId: string): Promise<string[]> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "CapacityListing"
    WHERE "vehicleId" = ${vehicleId} AND status IN ('ACTIVE', 'FULL', 'INACTIVE')
    ORDER BY id
    FOR UPDATE`;
  return rows.map((r) => r.id);
}

export async function lockListing(tx: Tx, listingId: string): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "CapacityListing" WHERE id = ${listingId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("İlan bulunamadı.");
}

export async function lockBooking(tx: Tx, bookingId: string): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Booking" WHERE id = ${bookingId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Rezervasyon bulunamadı.");
}

export async function lockUser(tx: Tx, userId: string): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
  if (rows.length === 0) throw notFound("Kullanıcı bulunamadı.");
}
