import { CalendarIcon, PackageIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CarrierLink } from "@/components/carrier-link";
import { RouteLine } from "@/components/listing-card";
import { BookingStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { estimatePrice } from "@/lib/domain/pricing";
import type { BookingStatus } from "@/lib/domain/types";
import { formatDateTime, formatDimensions, formatMoney, formatVolume, formatWeight } from "@/lib/format";
import { CARGO_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { BookingDto } from "@/server/dto";

const TIMELINE: BookingStatus[] = ["PENDING", "APPROVED", "LOADED", "IN_TRANSIT", "DELIVERED"];
const TIMELINE_LABELS = ["Talep", "Onay", "Yüklendi", "Yolda", "Teslim"];

/** ONAYLANDI → YÜKLENDİ → YOLDA → TESLİM EDİLDİ progress indicator. */
export function BookingTimeline({ status }: { status: BookingStatus }) {
  const index = TIMELINE.indexOf(status);
  if (index < 0) return null; // rejected / cancelled
  return (
    <ol className="flex items-center gap-1" aria-label="Sevkiyat durumu">
      {TIMELINE.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-1">
          <div className={cn("h-1.5 rounded-full", i <= index ? "bg-primary" : "bg-muted")} />
          <span className={cn("text-[10px]", i <= index ? "text-foreground" : "text-muted-foreground")}>
            {TIMELINE_LABELS[i]}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function BookingCard({ booking, perspective, actions }: {
  booking: BookingDto;
  perspective: "CARRIER" | "SHIPPER";
  actions?: ReactNode;
}) {
  const listing = booking.listing!;
  const estimated = estimatePrice(listing.priceType, listing.price, {
    volumeM3: booking.volumeM3,
    weightKg: booking.weightKg,
  });
  const dims = formatDimensions(booking.lengthCm, booking.widthCm, booking.heightCm);

  return (
    <Card>
      <CardContent className="grid gap-4 md:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge status={booking.status} />
            {booking.isFragile && <Badge variant="outline">Kırılabilir</Badge>}
            <span className="text-xs text-muted-foreground">Talep: {formatDateTime(booking.createdAt)}</span>
          </div>

          <Link href={`/listings/${listing.id}`} className="block hover:underline">
            <RouteLine listing={listing} />
          </Link>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="size-4" /> {formatDateTime(listing.departureAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <PackageIcon className="size-4" />
              {formatVolume(booking.volumeM3)} · {formatWeight(booking.weightKg)} · {CARGO_TYPE_LABELS[booking.cargoType]}
              {dims && ` · ${dims}`}
            </span>
          </div>

          {perspective === "CARRIER" && booking.shipper && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="font-medium">{booking.shipper.name}</span>
              {booking.shipper.phone && booking.status !== "PENDING" && (
                <a href={`tel:${booking.shipper.phone}`} className="flex items-center gap-1 text-primary">
                  <PhoneIcon className="size-3.5" /> {booking.shipper.phone}
                </a>
              )}
            </div>
          )}
          {perspective === "SHIPPER" && listing.carrier && (
            <div className="text-sm">
              Taşıyıcı: <CarrierLink carrier={listing.carrier} />
              {listing.vehicle && <span className="text-muted-foreground"> · {listing.vehicle.plate}</span>}
            </div>
          )}

          {booking.description && <p className="rounded-lg bg-muted p-2 text-sm">{booking.description}</p>}
          {booking.rejectionReason && (
            <p className="text-sm text-destructive">Neden: {booking.rejectionReason}</p>
          )}

          <BookingTimeline status={booking.status} />
        </div>

        <div className="flex flex-col gap-3 border-t pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-4">
          <div>
            <div className="text-xs text-muted-foreground">Tahmini ücret</div>
            <div className="text-lg font-semibold">{formatMoney(estimated)}</div>
            {booking.offeredPrice !== null && (
              <div className="text-xs text-muted-foreground">Teklif: {formatMoney(booking.offeredPrice)}</div>
            )}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </CardContent>
    </Card>
  );
}
