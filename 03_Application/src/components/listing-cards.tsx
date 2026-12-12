import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Rating, StatusBadge, VerificationBadge } from "@/components/badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { BodyType } from "@/lib/domain/types";
import { formatDate, formatDateTime, formatTons } from "@/lib/format";
import { BODY_TYPE_LABELS, CARGO_TYPE_LABELS } from "@/lib/labels";
import type { LoadDto, PublicVehicleDto, VehicleListingDto } from "@/server/dto";

export function RouteTitle({ from, to }: Readonly<{ from: string; to: string }>) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold">
      {from} <ArrowRightIcon className="size-4 text-muted-foreground" aria-label="→" /> {to}
    </span>
  );
}

interface Requirements {
  requiredBodyType: BodyType | null;
  requiresColdChain: boolean;
  requiredTempC: number | null;
  requiresAdr: boolean;
}

export function RequirementBadges({ load }: Readonly<{ load: Requirements }>) {
  return (
    <>
      {load.requiredBodyType && <Badge variant="secondary">{BODY_TYPE_LABELS[load.requiredBodyType]}</Badge>}
      {load.requiresColdChain && <Badge variant="outline">Soğuk zincir {load.requiredTempC} °C</Badge>}
      {load.requiresAdr && <Badge variant="outline">ADR şartı</Badge>}
    </>
  );
}

export function VehicleSummary({ vehicle }: Readonly<{ vehicle: PublicVehicleDto }>) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant="secondary">{BODY_TYPE_LABELS[vehicle.bodyType]}</Badge>
      <span className="text-sm">{formatTons(vehicle.maxTonnage)}</span>
      {vehicle.coolingMinC !== null && (
        <Badge variant="outline">
          {vehicle.coolingMinC}..{vehicle.coolingMaxC} °C
        </Badge>
      )}
      <VerificationBadge status={vehicle.verificationStatus} />
    </span>
  );
}

export function LoadCard({ load }: Readonly<{ load: LoadDto }>) {
  return (
    <Card data-testid="load-card">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Link href={`/loads/${load.id}`} className="hover:underline">
            <RouteTitle from={load.originCity} to={load.destinationCity} />
          </Link>
          <p className="text-sm text-muted-foreground">
            #{load.listingNo} · {CARGO_TYPE_LABELS[load.cargoType]} · {formatTons(load.weightTons)} · Yükleme: {formatDateTime(load.loadingAt)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <RequirementBadges load={load} />
          </div>
        </div>
        <div className="space-y-1 text-right">
          <StatusBadge status={load.status} />
          <div className="text-sm">{load.shipper.name}</div>
          <Rating average={load.shipper.ratingAvg} count={load.shipper.ratingCount} />
        </div>
      </CardContent>
    </Card>
  );
}

export function VehicleListingCard({ listing }: Readonly<{ listing: VehicleListingDto }>) {
  return (
    <Card data-testid="vehicle-listing-card">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Link href={`/vehicle-listings/${listing.id}`} className="hover:underline">
            <RouteTitle from={listing.originCity} to={listing.destinationCity} />
          </Link>
          <p className="text-sm text-muted-foreground">
            #{listing.listingNo} · Müsait: {formatDate(listing.availableFrom)} – {formatDate(listing.availableTo)}
          </p>
          <VehicleSummary vehicle={listing.vehicle} />
        </div>
        <div className="space-y-1 text-right">
          <div className="text-sm">{listing.carrier.name}</div>
          <Rating average={listing.carrier.ratingAvg} count={listing.carrier.ratingCount} />
        </div>
      </CardContent>
    </Card>
  );
}
