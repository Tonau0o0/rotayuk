import { ArrowRightIcon, CalendarIcon, StarIcon, TruckIcon } from "lucide-react";
import Link from "next/link";
import { CapacityMeter } from "@/components/capacity-meter";
import { CarrierLink } from "@/components/carrier-link";
import { OccupancyBadge } from "@/components/occupancy-badge";
import { ListingStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { MatchBreakdown } from "@/lib/domain/matching";
import { formatDateTime, formatMoney, formatNumber, formatShortDateTime, formatUntil } from "@/lib/format";
import { CARGO_TYPE_LABELS, PRICE_UNIT_SUFFIX, VEHICLE_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { ListingDto } from "@/server/dto";

function scoreColor(score: number) {
  if (score >= 80) return "bg-emerald-600 text-white";
  if (score >= 60) return "bg-blue-600 text-white";
  if (score >= 40) return "bg-amber-500 text-white";
  return "bg-zinc-400 text-white";
}

const BREAKDOWN_LABELS: Record<keyof MatchBreakdown, string> = {
  route: "Rota",
  date: "Tarih",
  capacity: "Kapasite",
  price: "Fiyat",
  rating: "Puan",
};

export function RouteLine({
  listing,
  className,
}: {
  listing: Pick<ListingDto, "originCity" | "destinationCity" | "stops">;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold", className)}>
      <span>{listing.originCity}</span>
      {listing.stops.map((s) => (
        <span key={s} className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <ArrowRightIcon className="size-3.5" /> {s}
        </span>
      ))}
      <ArrowRightIcon className="size-4 text-muted-foreground" />
      <span>{listing.destinationCity}</span>
    </div>
  );
}

/**
 * Whole card is clickable via a stretched link (::after overlay) so that the
 * carrier link inside can stay a separate, valid anchor.
 */
export function ListingCard({
  listing,
  score,
  breakdown,
  estimatedCost,
  showStatus = false,
  showArrival = false,
}: {
  listing: ListingDto;
  score?: number;
  breakdown?: MatchBreakdown;
  estimatedCost?: number;
  showStatus?: boolean;
  /** "kalkış → tahmini varış" instead of only the departure */
  showArrival?: boolean;
}) {
  const inactive = listing.status === "INACTIVE";
  return (
    <Card
      className={cn(
        "relative transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md",
        inactive && "opacity-60 grayscale",
      )}
    >
      <CardContent className="grid gap-4 sm:grid-cols-[1fr_220px]">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <Link
              href={`/listings/${listing.id}`}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
            >
              <RouteLine listing={listing} className="text-base" />
            </Link>
            {score !== undefined && (
              <div
                className={cn("shrink-0 rounded-lg px-2 py-1 text-center leading-none", scoreColor(score))}
                title="Eşleşme skoru"
              >
                <div className="text-lg font-bold tabular-nums">{score}</div>
                <div className="text-[10px] opacity-90">skor</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="size-4" />
              {showArrival
                ? `${formatShortDateTime(listing.departureAt)} → ${formatShortDateTime(listing.arrivalAt)}`
                : formatDateTime(listing.departureAt)}
            </span>
            {listing.vehicle && (
              <span className="flex items-center gap-1.5">
                <TruckIcon className="size-4" /> {VEHICLE_TYPE_LABELS[listing.vehicle.type]}
              </span>
            )}
            {listing.carrier && (
              <span className="flex items-center gap-1.5">
                <StarIcon className="size-4 fill-amber-400 text-amber-400" />
                {listing.carrier.ratingCount > 0
                  ? `${formatNumber(listing.carrier.ratingAvg)} (${listing.carrier.ratingCount})`
                  : "Yeni taşıyıcı"}
                <span>·</span>
                <CarrierLink carrier={listing.carrier} className="text-foreground" />
              </span>
            )}
          </div>

          {inactive && listing.inactiveUntil && (
            <p className="text-sm font-medium text-muted-foreground">
              Şu anda kullanılamıyor · {formatUntil(listing.inactiveUntil)} kadar kullanımda
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {showStatus && <ListingStatusBadge status={listing.status} />}
            <OccupancyBadge listing={listing} />
            {listing.acceptedCargoTypes.length === 0 ? (
              <Badge variant="outline">Tüm yük tipleri</Badge>
            ) : (
              listing.acceptedCargoTypes.map((t) => (
                <Badge key={t} variant="outline">
                  {CARGO_TYPE_LABELS[t]}
                </Badge>
              ))
            )}
          </div>

          {breakdown && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              {(Object.keys(BREAKDOWN_LABELS) as (keyof MatchBreakdown)[]).map((k) => (
                <span key={k}>
                  {BREAKDOWN_LABELS[k]}{" "}
                  <span className="font-medium tabular-nums">{Math.round(breakdown[k] * 100)}%</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <div>
            <div className="text-lg font-semibold">
              {formatMoney(listing.price)}{" "}
              <span className="text-sm font-normal text-muted-foreground">{PRICE_UNIT_SUFFIX[listing.priceType]}</span>
            </div>
            {estimatedCost !== undefined && listing.priceType !== "FIXED" && (
              <div className="text-xs text-muted-foreground">Tahmini: {formatMoney(estimatedCost)}</div>
            )}
          </div>
          <CapacityMeter
            remainingVolumeM3={listing.remainingVolumeM3}
            emptyVolumeM3={listing.emptyVolumeM3}
            remainingWeightKg={listing.remainingWeightKg}
            emptyWeightKg={listing.emptyWeightKg}
          />
        </div>
      </CardContent>
    </Card>
  );
}
