import { CalendarIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { CapacityMeter } from "@/components/capacity-meter";
import { RouteLine } from "@/components/listing-card";
import { EmptyState, PageHeader } from "@/components/page-header";
import { OccupancyBadge } from "@/components/occupancy-badge";
import { ListingStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatShortDateTime, formatUntil } from "@/lib/format";
import { PRICE_UNIT_SUFFIX } from "@/lib/labels";
import { listCarrierListings } from "@/server/services/listing-service";
import { listVehicles } from "@/server/services/vehicle-service";
import { requirePageUser } from "@/server/session";
import { NewListingPanel } from "./new-listing-panel";

export const metadata: Metadata = { title: "İlanlarım" };

export default async function CarrierListingsPage() {
  const user = await requirePageUser(["CARRIER"], "/carrier/listings");
  const [listings, vehicles] = await Promise.all([listCarrierListings(user.id), listVehicles(user.id)]);

  return (
    <div>
      <PageHeader title="İlanlarım" description="Aracınızdaki boş alanı ilan edin ve doluluğu takip edin." />
      <NewListingPanel vehicles={vehicles} defaultOpen={listings.length === 0 && vehicles.length > 0} />

      {listings.length === 0 ? (
        <EmptyState title="Henüz ilanınız yok." />
      ) : (
        <div className="grid gap-3">
          {listings.map((l) => {
            const open = l.status === "ACTIVE" || l.status === "FULL";
            const cancellable = open || l.status === "INACTIVE";
            const departed = l.hasDeparted;
            return (
              <Card key={l.id}>
                <CardContent className="grid gap-4 md:grid-cols-[1fr_240px]">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ListingStatusBadge status={l.status} />
                      <OccupancyBadge listing={l} />
                      {l.bookingCounts.pending > 0 && (
                        <Badge className="border-0 bg-amber-100 text-amber-900">{l.bookingCounts.pending} bekleyen talep</Badge>
                      )}
                      {l.bookingCounts.inProgress > 0 && (
                        <Badge variant="outline">{l.bookingCounts.inProgress} aktif sevkiyat</Badge>
                      )}
                      {l.bookingCounts.delivered > 0 && (
                        <Badge variant="outline">{l.bookingCounts.delivered} teslim</Badge>
                      )}
                    </div>
                    <Link href={`/listings/${l.id}`} className="block hover:underline">
                      <RouteLine listing={l} />
                    </Link>
                    {l.status === "INACTIVE" && l.inactiveUntil && (
                      <p className="text-sm font-medium text-muted-foreground">
                        Şu anda kullanılamıyor · {formatUntil(l.inactiveUntil)} kadar kullanımda
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <CalendarIcon className="size-4" /> {formatShortDateTime(l.departureAt)} →{" "}
                        {formatShortDateTime(l.arrivalAt)}
                      </span>
                      <span>
                        {formatMoney(l.price)} {PRICE_UNIT_SUFFIX[l.priceType]}
                      </span>
                      {l.vehicle && <span>{l.vehicle.plate}</span>}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {l.bookingCounts.pending + l.bookingCounts.inProgress > 0 && (
                        <Button asChild size="sm" variant="secondary">
                          <Link href={`/carrier/bookings?listingId=${l.id}`}>Talepleri gör</Link>
                        </Button>
                      )}
                      {open && departed && (
                        <ApiActionButton
                          size="sm"
                          variant="outline"
                          url={`/api/listings/${l.id}`}
                          method="PATCH"
                          body={{ status: "COMPLETED" }}
                          successText="İlan tamamlandı olarak işaretlendi."
                        >
                          Seferi tamamla
                        </ApiActionButton>
                      )}
                      {cancellable && (
                        <ApiActionButton
                          size="sm"
                          variant="destructive"
                          url={`/api/listings/${l.id}`}
                          method="PATCH"
                          body={{ status: "CANCELLED" }}
                          confirmText="İlanı iptal etmek istediğinize emin misiniz? Bekleyen talepler reddedilecek."
                          successText="İlan iptal edildi."
                          disabled={l.bookingCounts.inProgress > 0}
                          title={l.bookingCounts.inProgress > 0 ? "Aktif sevkiyatı olan ilan iptal edilemez" : undefined}
                        >
                          İptal et
                        </ApiActionButton>
                      )}
                    </div>
                  </div>
                  <CapacityMeter
                    remainingVolumeM3={l.remainingVolumeM3}
                    emptyVolumeM3={l.emptyVolumeM3}
                    remainingWeightKg={l.remainingWeightKg}
                    emptyWeightKg={l.emptyWeightKg}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
