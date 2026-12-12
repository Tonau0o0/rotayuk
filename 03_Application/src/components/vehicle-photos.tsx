"use client";

import { TruckIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { VehiclePhotoDto } from "@/server/dto";

/** Placeholder shown for vehicles without photos. */
export function VehiclePhotoPlaceholder({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex size-full items-center justify-center bg-muted text-muted-foreground", className)}
      aria-label="Fotoğraf yok"
      role="img"
    >
      <TruckIcon className="size-10 opacity-50" />
    </div>
  );
}

/** Cover photo (first) + clickable thumbnails. Images are already re-encoded WebP: no optimizer needed. */
export function VehicleGallery({ photos, alt }: { photos: VehiclePhotoDto[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const current = photos[Math.min(index, photos.length - 1)];

  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
        {current ? (
          <Image src={current.url} alt={alt} fill unoptimized sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
        ) : (
          <VehiclePhotoPlaceholder />
        )}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto">
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Fotoğraf ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative size-12 shrink-0 overflow-hidden rounded-md ring-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                i === index ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100",
              )}
            >
              <Image src={p.url} alt="" fill unoptimized sizes="48px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
