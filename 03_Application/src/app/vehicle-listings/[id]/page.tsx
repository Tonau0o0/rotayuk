import type { Metadata } from "next";
import { Rating } from "@/components/badges";
import { VehicleSummary } from "@/components/listing-cards";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { VEHICLE_LISTING_STATUS_LABELS } from "@/lib/labels";
import { orNotFound } from "@/server/page-data";
import { listOwnLoads } from "@/server/services/load-service";
import { getVehicleListing } from "@/server/services/vehicle-listing-service";
import { requirePageUser } from "@/server/session";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Boş araç ilanı" };

export default async function VehicleListingPage({ params }: Readonly<PageProps<"/vehicle-listings/[id]">>) {
  const { id } = await params;
  const user = await requirePageUser(undefined, `/vehicle-listings/${id}`);
  const listing = await orNotFound(getVehicleListing(id));
  const canRequest = user.role === "SHIPPER" && listing.status === "ACTIVE";
  const loads = canRequest ? (await listOwnLoads(user.id)).filter((l) => l.status === "ILAN_ACIK" || l.status === "TEKLIF_BEKLIYOR") : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title={`${listing.originCity} → ${listing.destinationCity}`}
        description={`İlan no: #${listing.listingNo} · ${VEHICLE_LISTING_STATUS_LABELS[listing.status]}`}
      />
      <Card>
        <CardContent className="space-y-3 text-sm">
          <VehicleSummary vehicle={listing.vehicle} />
          <p>
            Müsaitlik: <b>{formatDateTime(listing.availableFrom)}</b> – <b>{formatDateTime(listing.availableTo)}</b>
          </p>
          <p className="flex items-center gap-2">
            {listing.carrier.name} <Rating average={listing.carrier.ratingAvg} count={listing.carrier.ratingCount} />
          </p>
        </CardContent>
      </Card>
      {canRequest && (
        <Card>
          <CardHeader>
            <CardTitle>Taşıma talebi gönder</CardTitle>
          </CardHeader>
          <CardContent>
            <RequestForm vehicleListingId={id} loads={loads} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
