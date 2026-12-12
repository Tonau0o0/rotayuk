import { CalendarIcon, FlagIcon, StarIcon, TruckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CapacityMeter } from "@/components/capacity-meter";
import { CarrierLink } from "@/components/carrier-link";
import { OccupancyBadge } from "@/components/occupancy-badge";
import { RouteLine } from "@/components/listing-card";
import { ListingStatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { checkListingBookable } from "@/lib/domain/listing";
import { formatDateTime, formatDimensions, formatMoney, formatNumber, formatUntil } from "@/lib/format";
import { CARGO_TYPE_LABELS, PRICE_TYPE_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/labels";
import { getListing } from "@/server/services/listing-service";
import { getCurrentUser } from "@/server/session";
import { BookingForm } from "./booking-form";

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const listing = await getListing((await params).id);
  return { title: listing ? `${listing.originCity} → ${listing.destinationCity}` : "İlan bulunamadı" };
}

const NOT_BOOKABLE_MESSAGES = {
  DEPARTED: "Bu ilanın kalkış tarihi geçti; rezervasyon yapılamaz.",
  FULL: "Bu ilanın kapasitesi doldu.",
  NOT_ACTIVE: "Bu ilan artık rezervasyona açık değil.",
  INACTIVE: "Araç bu tarihlerde kullanılamıyor; rezervasyon kapalı.",
} as const;

export default async function ListingDetailPage({ params }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const [listing, user] = await Promise.all([getListing(id), getCurrentUser()]);
  if (!listing) notFound();

  const bookability = checkListingBookable(
    { status: listing.status, departureAt: new Date(listing.departureAt) },
    new Date(),
  );
  const inactiveText =
    listing.status === "INACTIVE" && listing.inactiveUntil
      ? `Şu anda kullanılamıyor · ${formatUntil(listing.inactiveUntil)} kadar kullanımda`
      : null;
  const dims = listing.vehicle
    ? formatDimensions(listing.vehicle.lengthCm, listing.vehicle.widthCm, listing.vehicle.heightCm)
    : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <ListingStatusBadge status={listing.status} />
              {listing.vehicle && <Badge variant="outline">{VEHICLE_TYPE_LABELS[listing.vehicle.type]}</Badge>}
              <OccupancyBadge listing={listing} />
            </div>
            <CardTitle>
              <RouteLine listing={listing} className="text-xl" />
            </CardTitle>
            <CardDescription>
              {listing.carrier && (
                <span className="flex items-center gap-1.5">
                  <StarIcon className="size-4 fill-amber-400 text-amber-400" />
                  <CarrierLink carrier={listing.carrier} className="text-foreground" /> ·{" "}
                  {listing.carrier.ratingCount > 0
                    ? `${formatNumber(listing.carrier.ratingAvg)} / 5 (${listing.carrier.ratingCount} değerlendirme)`
                    : "henüz değerlendirme yok"}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            {inactiveText && (
              <Alert className="bg-muted">
                <AlertDescription className="font-medium">{inactiveText}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2 text-sm">
                <CalendarIcon className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <div className="text-muted-foreground">Kalkış</div>
                  <div className="font-medium">{formatDateTime(listing.departureAt)}</div>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <FlagIcon className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <div className="text-muted-foreground">Tahmini varış</div>
                  <div className="font-medium">{formatDateTime(listing.arrivalAt)}</div>
                </div>
              </div>
              {dims && (
                <div className="flex items-start gap-2 text-sm">
                  <TruckIcon className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <div className="text-muted-foreground">Kasa ölçüleri (U × G × Y)</div>
                    <div className="font-medium">{dims}</div>
                  </div>
                </div>
              )}
              <div className="text-sm">
                <div className="text-muted-foreground">Fiyat</div>
                <div className="font-medium">
                  {formatMoney(listing.price)} · {PRICE_TYPE_LABELS[listing.priceType]}
                </div>
              </div>
            </div>

            <CapacityMeter
              remainingVolumeM3={listing.remainingVolumeM3}
              emptyVolumeM3={listing.emptyVolumeM3}
              remainingWeightKg={listing.remainingWeightKg}
              emptyWeightKg={listing.emptyWeightKg}
            />

            <div className="space-y-1.5">
              <div className="text-sm text-muted-foreground">Kabul edilen yük tipleri</div>
              <div className="flex flex-wrap gap-1.5">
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
            </div>

            {listing.notes && (
              <div className="rounded-lg bg-muted p-3 text-sm">
                <div className="mb-1 text-xs font-medium text-muted-foreground">Taşıyıcının notu</div>
                {listing.notes}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <aside>
        <Card className="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Rezervasyon talebi</CardTitle>
            <CardDescription>Talebiniz taşıyıcı onaylayana kadar kapasiteden düşülmez.</CardDescription>
          </CardHeader>
          <CardContent>
            {!bookability.bookable ? (
              <Alert>
                <AlertDescription>
                  {bookability.reason === "INACTIVE" && inactiveText
                    ? inactiveText
                    : NOT_BOOKABLE_MESSAGES[bookability.reason]}
                </AlertDescription>
              </Alert>
            ) : !user ? (
              <div className="grid gap-3">
                <p className="text-sm text-muted-foreground">Rezervasyon için yük sahibi hesabıyla giriş yapın.</p>
                <Button asChild>
                  <Link href={`/login?callbackUrl=/listings/${listing.id}`}>Giriş yap</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/register?role=SHIPPER">Yük sahibi olarak kaydol</Link>
                </Button>
              </div>
            ) : user.role !== "SHIPPER" ? (
              <Alert>
                <AlertDescription>Rezervasyon talebini yalnızca yük sahibi hesapları gönderebilir.</AlertDescription>
              </Alert>
            ) : (
              <BookingForm listing={listing} />
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
