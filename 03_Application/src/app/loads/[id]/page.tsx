import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { Rating, StatusBadge } from "@/components/badges";
import { RequirementBadges } from "@/components/listing-cards";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ShipmentStatus } from "@/lib/domain/types";
import { formatDateTime, formatTons } from "@/lib/format";
import { CARGO_TYPE_LABELS } from "@/lib/labels";
import { orNotFound } from "@/server/page-data";
import { getLoad } from "@/server/services/load-service";
import { listVehicles } from "@/server/services/vehicle-service";
import { requirePageUser } from "@/server/session";
import { OfferForm } from "./offer-form";

export const metadata: Metadata = { title: "Yük ilanı" };

const isOpenStatus = (status: ShipmentStatus) => status === "ILAN_ACIK" || status === "TEKLIF_BEKLIYOR";

function OwnerActions({ id, status }: Readonly<{ id: string; status: ShipmentStatus }>) {
  if (status === "TASLAK") {
    return (
      <>
        <ApiActionButton url={`/api/loads/${id}/publish`} successText="İlan yayınlandı.">
          Yayınla
        </ApiActionButton>
        <Button asChild variant="outline">
          <Link href={`/loads/${id}/edit`}>Düzenle</Link>
        </Button>
      </>
    );
  }
  if (!isOpenStatus(status)) return null;
  return (
    <>
      {status === "TEKLIF_BEKLIYOR" && (
        <Button asChild>
          <Link href="/offers">Teklifleri gör</Link>
        </Button>
      )}
      <ApiActionButton url={`/api/loads/${id}/cancel`} variant="destructive" confirmText="İlan iptal edilsin mi?" successText="İlan iptal edildi.">
        İlanı iptal et
      </ApiActionButton>
    </>
  );
}

export default async function LoadPage({ params }: Readonly<PageProps<"/loads/[id]">>) {
  const { id } = await params;
  const user = await requirePageUser(undefined, `/loads/${id}`);
  const load = await orNotFound(getLoad(user, id));
  const isOwner = load.shipper.id === user.id;
  const canOffer = user.role === "CARRIER" && isOpenStatus(load.status);
  const vehicles = canOffer ? await listVehicles(user.id) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={`${load.originCity} → ${load.destinationCity}`} description={`İlan no: #${load.listingNo}`} actions={<StatusBadge status={load.status} />} />
      <Card>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div>Yük türü: <b>{CARGO_TYPE_LABELS[load.cargoType]}</b></div>
          <div>Ağırlık: <b>{formatTons(load.weightTons)}</b></div>
          <div>Yükleme: <b>{formatDateTime(load.loadingAt)}</b></div>
          <div className="flex items-center gap-2">{load.shipper.name} <Rating average={load.shipper.ratingAvg} count={load.shipper.ratingCount} /></div>
          <div className="flex flex-wrap gap-1.5 sm:col-span-2"><RequirementBadges load={load} /></div>
          {load.notes && <p className="whitespace-pre-wrap sm:col-span-2">{load.notes}</p>}
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-2">
        {load.shipmentId && <Button asChild><Link href={`/shipments/${load.shipmentId}`}>Sevkiyata git</Link></Button>}
        {isOwner && <OwnerActions id={id} status={load.status} />}
      </div>
      {canOffer && (
        <Card>
          <CardHeader><CardTitle>Teklif gönder</CardTitle></CardHeader>
          <CardContent><OfferForm loadId={id} vehicles={vehicles} /></CardContent>
        </Card>
      )}
    </div>
  );
}
