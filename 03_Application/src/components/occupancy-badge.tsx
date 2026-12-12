import { listingOccupancy, occupancyPercent } from "@/lib/domain/occupancy";
import { cn } from "@/lib/utils";
import type { ListingDto } from "@/server/dto";

type CapacityFields = Pick<ListingDto, "emptyVolumeM3" | "emptyWeightKg" | "remainingVolumeM3" | "remainingWeightKg">;

export function listingOccupancyPercent(l: CapacityFields): number {
  return occupancyPercent(
    listingOccupancy(
      { volumeM3: l.emptyVolumeM3, weightKg: l.emptyWeightKg },
      { volumeM3: l.remainingVolumeM3, weightKg: l.remainingWeightKg },
    ),
  );
}

/** "Doluluk %62": 1 - remaining / empty, larger of volume / weight. */
export function OccupancyBadge({ listing, className }: { listing: CapacityFields; className?: string }) {
  const pct = listingOccupancyPercent(listing);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums",
        className,
      )}
      title="Doluluk oranı (hacim ve ağırlıktan büyük olan)"
    >
      Doluluk %{pct}
    </span>
  );
}
