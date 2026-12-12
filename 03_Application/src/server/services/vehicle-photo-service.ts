import { prisma } from "@/lib/db";
import { LOGO_MAX_PX, MAX_VEHICLE_PHOTOS, uploadUrl, VEHICLE_PHOTO_MAX_PX } from "@/lib/uploads";
import type { Actor } from "../actor";
import { toVehiclePhotoDtos, type VehiclePhotoDto } from "../dto";
import { conflict, notFound } from "../errors";
import { processUploadedImage } from "../images/process-image";
import { deleteStoredQuietly, generateStorageKey, getStorage } from "../storage";
import { TX_OPTIONS, type Tx } from "./db-types";
import { lockVehicle } from "./locks";

/**
 * Vehicle photos and carrier logos.
 *
 * Flow for uploads: validate + re-encode (sharp) → write the file under a
 * random key → insert the DB row in a transaction that holds the vehicle lock
 * (photo limit and the single cover are enforced there). If the transaction
 * fails, the file is removed again. Files of deleted rows are removed after
 * the commit. Only the vehicle's owner may change its photos.
 */

async function assertOwnedVehicle(actor: Actor, vehicleId: string): Promise<void> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { carrierId: true } });
  if (!vehicle || vehicle.carrierId !== actor.id) throw notFound("Araç bulunamadı.");
}

async function lockOwnedVehicle(tx: Tx, actor: Actor, vehicleId: string): Promise<void> {
  const vehicle = await lockVehicle(tx, vehicleId);
  if (vehicle.carrierId !== actor.id) throw notFound("Araç bulunamadı.");
}

const tooMany = () => conflict(`Bir araca en fazla ${MAX_VEHICLE_PHOTOS} fotoğraf eklenebilir.`);

async function listPhotos(tx: Tx, vehicleId: string): Promise<VehiclePhotoDto[]> {
  return toVehiclePhotoDtos(await tx.vehiclePhoto.findMany({ where: { vehicleId } }));
}

export async function addVehiclePhoto(actor: Actor, vehicleId: string, file: unknown): Promise<VehiclePhotoDto[]> {
  // Cheap checks first, so we do not decode images for nothing.
  await assertOwnedVehicle(actor, vehicleId);
  if ((await prisma.vehiclePhoto.count({ where: { vehicleId } })) >= MAX_VEHICLE_PHOTOS) throw tooMany();

  const image = await processUploadedImage(file, VEHICLE_PHOTO_MAX_PX);
  const key = generateStorageKey();
  await getStorage().put(key, image.data, image.contentType);

  try {
    return await prisma.$transaction(async (tx) => {
      await lockOwnedVehicle(tx, actor, vehicleId);
      const existing = await tx.vehiclePhoto.findMany({
        where: { vehicleId },
        select: { sortOrder: true },
      });
      if (existing.length >= MAX_VEHICLE_PHOTOS) throw tooMany();
      await tx.vehiclePhoto.create({
        data: {
          vehicleId,
          storageKey: key,
          isCover: existing.length === 0,
          sortOrder: existing.reduce((max, p) => Math.max(max, p.sortOrder + 1), 0),
        },
      });
      return listPhotos(tx, vehicleId);
    }, TX_OPTIONS);
  } catch (error) {
    await deleteStoredQuietly(key);
    throw error;
  }
}

/** Deletes a photo; if it was the cover, the next photo becomes the cover. */
export async function deleteVehiclePhoto(
  actor: Actor,
  vehicleId: string,
  photoId: string,
): Promise<VehiclePhotoDto[]> {
  let removedKey: string | null = null;
  const photos = await prisma.$transaction(async (tx) => {
    await lockOwnedVehicle(tx, actor, vehicleId);
    const photo = await tx.vehiclePhoto.findFirst({ where: { id: photoId, vehicleId } });
    if (!photo) throw notFound("Fotoğraf bulunamadı.");

    await tx.vehiclePhoto.delete({ where: { id: photo.id } });
    removedKey = photo.storageKey;
    if (photo.isCover) {
      const next = await tx.vehiclePhoto.findFirst({ where: { vehicleId }, orderBy: { sortOrder: "asc" } });
      if (next) await tx.vehiclePhoto.update({ where: { id: next.id }, data: { isCover: true } });
    }
    return listPhotos(tx, vehicleId);
  }, TX_OPTIONS);
  await deleteStoredQuietly(removedKey);
  return photos;
}

/** Makes the photo the vehicle's single cover photo. */
export async function setVehicleCoverPhoto(
  actor: Actor,
  vehicleId: string,
  photoId: string,
): Promise<VehiclePhotoDto[]> {
  return prisma.$transaction(async (tx) => {
    await lockOwnedVehicle(tx, actor, vehicleId);
    const photo = await tx.vehiclePhoto.findFirst({ where: { id: photoId, vehicleId } });
    if (!photo) throw notFound("Fotoğraf bulunamadı.");
    await tx.vehiclePhoto.updateMany({ where: { vehicleId, isCover: true }, data: { isCover: false } });
    await tx.vehiclePhoto.update({ where: { id: photo.id }, data: { isCover: true } });
    return listPhotos(tx, vehicleId);
  }, TX_OPTIONS);
}

/** Uploads / replaces the carrier's logo; the previous file is removed after the update. */
export async function setCarrierLogo(actor: Actor, file: unknown): Promise<{ logoUrl: string }> {
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { role: true, logoKey: true } });
  if (!user || user.role !== "CARRIER") throw notFound("Profil bulunamadı.");

  const image = await processUploadedImage(file, LOGO_MAX_PX);
  const key = generateStorageKey();
  await getStorage().put(key, image.data, image.contentType);
  try {
    await prisma.user.update({ where: { id: actor.id }, data: { logoKey: key } });
  } catch (error) {
    await deleteStoredQuietly(key);
    throw error;
  }
  await deleteStoredQuietly(user.logoKey);
  return { logoUrl: uploadUrl(key) };
}
