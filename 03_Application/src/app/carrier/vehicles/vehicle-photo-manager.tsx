"use client";

import { StarIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { ApiActionButton } from "@/components/api-action-button";
import { ImageUploadButton } from "@/components/image-upload-button";
import { MAX_VEHICLE_PHOTOS } from "@/lib/uploads";
import type { VehiclePhotoDto } from "@/server/dto";

/** Owner's photo management: upload (max 5), make cover, delete. */
export function VehiclePhotoManager({ vehicleId, photos }: { vehicleId: string; photos: VehiclePhotoDto[] }) {
  const full = photos.length >= MAX_VEHICLE_PHOTOS;
  return (
    <div className="space-y-2">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((p) => (
            <li key={p.id} className="space-y-1">
              <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
                <Image src={p.url} alt="Araç fotoğrafı" fill unoptimized sizes="120px" className="object-cover" />
                {p.isCover && (
                  <span className="absolute top-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    Kapak
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                {!p.isCover && (
                  <ApiActionButton
                    size="icon-xs"
                    variant="outline"
                    url={`/api/vehicles/${vehicleId}/photos/${p.id}`}
                    method="PATCH"
                    body={{ isCover: true }}
                    successText="Kapak fotoğrafı güncellendi."
                    aria-label="Kapak yap"
                    title="Kapak yap"
                  >
                    <StarIcon />
                  </ApiActionButton>
                )}
                <ApiActionButton
                  size="icon-xs"
                  variant="outline"
                  url={`/api/vehicles/${vehicleId}/photos/${p.id}`}
                  method="DELETE"
                  confirmText="Fotoğraf silinsin mi?"
                  successText="Fotoğraf silindi."
                  aria-label="Fotoğrafı sil"
                  title="Sil"
                >
                  <Trash2Icon />
                </ApiActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <ImageUploadButton
          url={`/api/vehicles/${vehicleId}/photos`}
          label="Fotoğraf ekle"
          successText="Fotoğraf eklendi."
          disabled={full}
          size="xs"
        />
        <span className="text-xs text-muted-foreground">
          {photos.length}/{MAX_VEHICLE_PHOTOS} · JPEG, PNG, WebP · en fazla 5 MB
        </span>
      </div>
    </div>
  );
}
