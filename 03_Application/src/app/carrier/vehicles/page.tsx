import type { Metadata } from "next";
import { ApiActionButton } from "@/components/api-action-button";
import { EmptyState, PageHeader } from "@/components/page-header";
import { VehicleGallery } from "@/components/vehicle-photos";
import { VehicleStatusBadge } from "@/components/vehicle-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDimensions, formatShortDateTime, formatVolume, formatWeight } from "@/lib/format";
import { BLOCK_REASON_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/labels";
import { listCarrierVehicles, type VehicleDetailDto } from "@/server/services/vehicle-service";
import { requirePageUser } from "@/server/session";
import { VehicleBlockDialog } from "./vehicle-block-dialog";
import { VehicleForm } from "./vehicle-form";
import { VehiclePhotoManager } from "./vehicle-photo-manager";

export const metadata: Metadata = { title: "Araçlarım" };

function BlockList({ vehicle }: { vehicle: VehicleDetailDto }) {
  if (vehicle.blocks.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-muted-foreground">Kullanım dışı kayıtları</div>
      <ul className="divide-y rounded-lg border text-sm">
        {vehicle.blocks.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <div>
              <div className="font-medium">
                {BLOCK_REASON_LABELS[b.reason]}
                {b.isRunning && <span className="ml-2 text-xs font-normal text-muted-foreground">(devam ediyor)</span>}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatShortDateTime(b.startAt)} – {formatShortDateTime(b.endAt)}
                {b.note && ` · ${b.note}`}
              </div>
            </div>
            <div className="flex gap-1.5">
              {b.isRunning && (
                <ApiActionButton
                  size="xs"
                  variant="outline"
                  url={`/api/vehicles/${vehicle.id}/blocks/${b.id}`}
                  method="PATCH"
                  body={{ action: "END_NOW" }}
                  confirmText="Kayıt şimdi sona erdirilsin mi? Kalkışı gelecekte olan ilgili ilanlar tekrar aktif olur."
                  successText="Kayıt erken bitirildi."
                >
                  Erken bitir
                </ApiActionButton>
              )}
              <ApiActionButton
                size="xs"
                variant="ghost"
                url={`/api/vehicles/${vehicle.id}/blocks/${b.id}`}
                method="DELETE"
                confirmText="Kayıt silinsin mi? Kalkışı gelecekte olan ilgili ilanlar tekrar aktif olur."
                successText="Kayıt silindi."
              >
                Sil
              </ApiActionButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function VehicleCard({ vehicle }: { vehicle: VehicleDetailDto }) {
  const dims = formatDimensions(vehicle.lengthCm, vehicle.widthCm, vehicle.heightCm);
  return (
    <Card className="pt-0">
      <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
        <div className="sm:pt-4 sm:pl-4">
          <VehicleGallery photos={vehicle.photos ?? []} alt={`${VEHICLE_TYPE_LABELS[vehicle.type]} ${vehicle.plate}`} />
        </div>
        <div className="space-y-3 px-4 sm:px-0 sm:pt-4 sm:pr-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{vehicle.plate}</CardTitle>
              <div className="text-sm text-muted-foreground">{VEHICLE_TYPE_LABELS[vehicle.type]}</div>
            </div>
            <VehicleStatusBadge status={vehicle.status} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>
              <span className="text-muted-foreground">Hacim </span>
              <span className="font-medium tabular-nums">{formatVolume(vehicle.totalVolumeM3)}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Maks. ağırlık </span>
              <span className="font-medium tabular-nums">{formatWeight(vehicle.maxWeightKg)}</span>
            </span>
            {dims && (
              <span>
                <span className="text-muted-foreground">Kasa </span>
                <span className="font-medium">{dims}</span>
              </span>
            )}
          </div>
          <VehiclePhotoManager vehicleId={vehicle.id} photos={vehicle.photos ?? []} />
          <BlockList vehicle={vehicle} />
          <VehicleBlockDialog vehicleId={vehicle.id} plate={vehicle.plate} />
        </div>
      </div>
    </Card>
  );
}

export default async function CarrierVehiclesPage() {
  const user = await requirePageUser(["CARRIER"], "/carrier/vehicles");
  const vehicles = await listCarrierVehicles(user.id);

  return (
    <div>
      <PageHeader
        title="Araçlarım"
        description="İlan açabilmek için önce aracınızı ekleyin. Fotoğraflar ve anlık durum herkese açık profilinizde görünür."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {vehicles.length === 0 ? (
            <EmptyState title="Henüz araç eklemediniz.">Formdan ilk aracınızı ekleyin.</EmptyState>
          ) : (
            vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} />)
          )}
        </div>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Yeni araç</CardTitle>
          </CardHeader>
          <CardContent>
            <VehicleForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
