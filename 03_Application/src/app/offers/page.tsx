import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { Rating } from "@/components/badges";
import { RouteTitle, VehicleSummary } from "@/components/listing-cards";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime, formatTons } from "@/lib/format";
import { OFFER_DIRECTION_LABELS, OFFER_STATUS_LABELS } from "@/lib/labels";
import { listOffers } from "@/server/services/offer-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Teklifler ve talepler" };

type OfferItem = Awaited<ReturnType<typeof listOffers>>[number];

function OfferActions({ offer }: Readonly<{ offer: OfferItem }>) {
  if (offer.shipmentId) {
    return (
      <Button asChild size="sm">
        <Link href={`/shipments/${offer.shipmentId}`}>Sevkiyata git</Link>
      </Button>
    );
  }
  if (offer.status !== "PENDING") return null;
  const url = `/api/offers/${offer.id}`;
  if (!offer.incoming) {
    return (
      <ApiActionButton size="sm" variant="outline" url={`${url}/withdraw`} successText="Teklif geri çekildi.">
        Geri çek
      </ApiActionButton>
    );
  }
  return (
    <>
      <ApiActionButton size="sm" url={`${url}/accept`} successText="Eşleşme onaylandı.">
        Onayla
      </ApiActionButton>
      <ApiActionButton size="sm" variant="outline" url={`${url}/reject`} successText="Teklif reddedildi.">
        Reddet
      </ApiActionButton>
    </>
  );
}

function OfferCard({ offer, viewerId }: Readonly<{ offer: OfferItem; viewerId: string }>) {
  const other = offer.carrier.id === viewerId ? offer.shipper : offer.carrier;
  return (
    <Card data-testid="offer-card">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5 text-sm">
          <Link href={`/loads/${offer.load.id}`} className="hover:underline">
            <RouteTitle from={offer.load.originCity} to={offer.load.destinationCity} />
          </Link>
          <p className="text-muted-foreground">
            #{offer.load.listingNo} · {formatTons(offer.load.weightTons)} · Yükleme: {formatDateTime(offer.load.loadingAt)}
          </p>
          <VehicleSummary vehicle={offer.vehicle} />
          <p className="flex items-center gap-2">
            {OFFER_DIRECTION_LABELS[offer.direction]} · {other.name} <Rating average={other.ratingAvg} count={other.ratingCount} />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{OFFER_STATUS_LABELS[offer.status]}</Badge>
          <OfferActions offer={offer} />
        </div>
      </CardContent>
    </Card>
  );
}

export default async function OffersPage() {
  const user = await requirePageUser(["SHIPPER", "CARRIER"], "/offers");
  const offers = await listOffers(user.id);
  const groups = [
    { title: "Gelen", items: offers.filter((o) => o.incoming) },
    { title: "Gönderilen", items: offers.filter((o) => !o.incoming) },
  ];
  return (
    <>
      <PageHeader title="Teklifler ve talepler" />
      {offers.length === 0 && <EmptyState title="Henüz teklif veya talep yok." />}
      <div className="space-y-6">
        {groups.map(
          (g) =>
            g.items.length > 0 && (
              <section key={g.title} className="space-y-3">
                <h2 className="font-medium">{g.title}</h2>
                {g.items.map((o) => (
                  <OfferCard key={o.id} offer={o} viewerId={user.id} />
                ))}
              </section>
            ),
        )}
      </div>
    </>
  );
}
