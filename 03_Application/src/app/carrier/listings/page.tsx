import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { VehicleListingCard } from "@/components/listing-cards";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VEHICLE_LISTING_STATUS_LABELS } from "@/lib/labels";
import { listOwnVehicleListings } from "@/server/services/vehicle-listing-service";
import { listVehicles } from "@/server/services/vehicle-service";
import { requirePageUser } from "@/server/session";
import { VehicleListingForm } from "./listing-form";

export const metadata: Metadata = { title: "Boş araç ilanlarım" };

export default async function OwnVehicleListingsPage() {
  const user = await requirePageUser(["CARRIER"], "/carrier/listings");
  const [listings, vehicles] = await Promise.all([listOwnVehicleListings(user.id), listVehicles(user.id)]);

  return (
    <div className="space-y-6">
      <PageHeader title="Boş araç ilanlarım" />
      <Card>
        <CardHeader>
          <CardTitle>Yeni boş araç ilanı</CardTitle>
        </CardHeader>
        <CardContent>
          {vehicles.length > 0 ? (
            <VehicleListingForm key={listings.length} vehicles={vehicles} />
          ) : (
            <p className="text-sm">
              İlan için önce <Link href="/carrier/vehicles" className="underline">araç ekleyin</Link>.
            </p>
          )}
        </CardContent>
      </Card>
      {listings.length === 0 ? (
        <EmptyState title="Henüz boş araç ilanınız yok." />
      ) : (
        <div className="grid gap-3">
          {listings.map((l) => (
            <div key={l.id} className="space-y-1">
              <VehicleListingCard listing={l} />
              <div className="flex items-center gap-2 pl-4">
                <Badge variant="outline">{VEHICLE_LISTING_STATUS_LABELS[l.status]}</Badge>
                {l.status === "ACTIVE" && (
                  <ApiActionButton
                    size="sm"
                    variant="ghost"
                    url={`/api/vehicle-listings/${l.id}/cancel`}
                    confirmText="İlan iptal edilsin mi?"
                    successText="İlan iptal edildi."
                  >
                    İptal et
                  </ApiActionButton>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
