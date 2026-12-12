import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/badges";
import { RouteTitle } from "@/components/listing-cards";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime, formatTons } from "@/lib/format";
import { listShipments } from "@/server/services/shipment-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Sevkiyatlar" };

export default async function ShipmentsPage() {
  const user = await requirePageUser(undefined, "/shipments");
  const shipments = await listShipments(user);
  return (
    <>
      <PageHeader title="Sevkiyatlar" />
      {shipments.length === 0 && <EmptyState title="Henüz sevkiyat yok." />}
      <div className="grid gap-3">
        {shipments.map((s) => (
          <Card key={s.id} data-testid="shipment-card">
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-sm">
                <Link href={`/shipments/${s.id}`} className="hover:underline">
                  <RouteTitle from={s.load.originCity} to={s.load.destinationCity} />
                </Link>
                <p className="text-muted-foreground">
                  #{s.load.listingNo} · {formatTons(s.load.weightTons)} · Yükleme: {formatDateTime(s.load.loadingAt)}
                </p>
                <p>
                  {s.load.shipper.name} ↔ {s.carrier.name}
                </p>
              </div>
              <StatusBadge status={s.status} />
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
