import type { Metadata } from "next";
import { ApiActionButton } from "@/components/api-action-button";
import { Rating, StatusBadge } from "@/components/badges";
import { VehicleSummary } from "@/components/listing-cards";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cityLocation, type TurkishCity } from "@/lib/constants/cities";
import { canReview } from "@/lib/domain/review";
import { LIMITS, type Role } from "@/lib/domain/types";
import { formatDateTime, formatTons } from "@/lib/format";
import { CARGO_TYPE_LABELS, DELAY_REASON_LABELS } from "@/lib/labels";
import type { ShipmentDto } from "@/server/dto";
import { orNotFound } from "@/server/page-data";
import { getShipment } from "@/server/services/shipment-service";
import { requirePageUser } from "@/server/session";
import { LiveTracking } from "./live-tracking";
import { LocationSharing } from "./location-sharing";
import { CancelForm, DelayForm, DeliverForm, ReviewForm, StartButton } from "./shipment-forms";

export const metadata: Metadata = { title: "Sevkiyat" };

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Summary({ shipment }: Readonly<{ shipment: ShipmentDto }>) {
  const { load, carrier, vehicle } = shipment;
  const events = [
    ["Eşleşme", shipment.matchedAt],
    ["Yola çıkış", shipment.departedAt],
    ["Teslim", shipment.deliveredAt],
    ["İptal", shipment.cancelledAt],
  ] as const;
  return (
    <Card>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          Yük: <b>{CARGO_TYPE_LABELS[load.cargoType]}</b>, {formatTons(load.weightTons)}
        </div>
        <div>
          Yükleme: <b>{formatDateTime(load.loadingAt)}</b>
        </div>
        <div className="flex items-center gap-2" data-testid="shipper">
          Yük sahibi: <b>{load.shipper.name}</b> <Rating average={load.shipper.ratingAvg} count={load.shipper.ratingCount} />
        </div>
        <div className="flex items-center gap-2" data-testid="carrier">
          Taşıyıcı: <b>{carrier.name}</b> <Rating average={carrier.ratingAvg} count={carrier.ratingCount} />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          Araç: <b>{vehicle.plate}</b> <VehicleSummary vehicle={vehicle} />
        </div>
        <ul className="text-muted-foreground sm:col-span-2">
          {events.map(([label, at]) => at && <li key={label}>{label}: {formatDateTime(at)}</li>)}
          {shipment.cancelReason && <li>İptal gerekçesi: {shipment.cancelReason}</li>}
        </ul>
      </CardContent>
    </Card>
  );
}

function DelayList({ delays }: Readonly<{ delays: ShipmentDto["delays"] }>) {
  if (delays.length === 0) return null;
  return (
    <Section title="Gecikme bildirimleri">
      <ul className="space-y-1 text-sm" data-testid="delays">
        {delays.map((d) => (
          <li key={d.id}>
            <b>{DELAY_REASON_LABELS[d.reason]}</b> · yaklaşık {d.minutes} dk · {formatDateTime(d.createdAt)}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ReviewList({ reviews }: Readonly<{ reviews: ShipmentDto["reviews"] }>) {
  return (
    <ul className="space-y-2 text-sm" data-testid="reviews">
      {reviews.map((r) => (
        <li key={r.id}>
          <b>{r.authorName}</b>: {r.rating}/5
          {r.comment && <p className="whitespace-pre-wrap text-muted-foreground">{r.comment}</p>}
        </li>
      ))}
    </ul>
  );
}

/** FR-11 / BR-05: form yalnız sunucunun puanlamaya izin verdiği durumda açılır; aksi halde gerekçe gösterilir (AC-08-2). */
function ReviewSection({ shipment, userId }: Readonly<{ shipment: ShipmentDto; userId: string }>) {
  const { id, status, load, carrier, reviews } = shipment;
  const decision = canReview({ status, isParty: true, alreadyReviewed: reviews.some((r) => r.authorId === userId) });
  return (
    <Section title="Değerlendirme">
      <ReviewList reviews={reviews} />
      {decision.allowed ? (
        <ReviewForm shipmentId={id} targetName={userId === carrier.id ? load.shipper.name : carrier.name} />
      ) : (
        <p className="mt-3 text-sm text-muted-foreground" data-testid="review-blocked">{decision.reason}</p>
      )}
    </Section>
  );
}

/** Yoldaki sevkiyatta taşıyıcının işlemleri (FR-09, FR-10, FR-12). */
function CarrierActions({ shipment }: Readonly<{ shipment: ShipmentDto }>) {
  const { id, load } = shipment;
  return (
    <>
      <Section title="Konum paylaşımı">
        <LocationSharing shipmentId={id} originCity={load.originCity} destinationCity={load.destinationCity} />
      </Section>
      <Section title="Teslimatı onayla">
        <DeliverForm shipmentId={id} />
      </Section>
      <Section title="Gecikme bildir">
        <DelayForm shipmentId={id} />
      </Section>
    </>
  );
}

/** CR-01: kod kilitlendiyse yenileme düğmesi, hak dolduysa yönetici yönlendirmesi */
function LockedCodeNotice({ shipment }: Readonly<{ shipment: ShipmentDto }>) {
  const { id, status, failedCodeAttempts = 0, codeRenewals = 0 } = shipment;
  if (status !== "YOLDA" || failedCodeAttempts < LIMITS.deliveryCodeAttempts) return null;
  const remaining = LIMITS.deliveryCodeRenewals - codeRenewals;
  return (
    <Alert variant="destructive" className="mt-3">
      <AlertDescription>
        <p>Kod, {LIMITS.deliveryCodeAttempts} hatalı deneme nedeniyle kilitlendi. {remaining === 0 && "Yenileme hakkı doldu; yöneticiyle iletişime geçin."}</p>
        {remaining > 0 && (
          <ApiActionButton url={`/api/shipments/${id}/code`} size="sm" successText="Yeni teslim kodu oluşturuldu.">
            Yeni kod oluştur ({remaining} hak)
          </ApiActionButton>
        )}
      </AlertDescription>
    </Alert>
  );
}

/** Teslim kodu ve canlı takip yalnız yük sahibinin ekranındadır. */
function ShipperPanel({ shipment }: Readonly<{ shipment: ShipmentDto }>) {
  const { id, load, status } = shipment;
  return (
    <>
      <Section title="Teslim kodu">
        <p className="font-mono text-3xl tracking-widest" data-testid="delivery-code">
          {shipment.deliveryCode}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Yükü teslim aldığınızda bu kodu sürücüye söyleyin. Kod taşıyıcıya gösterilmez.
        </p>
        <LockedCodeNotice shipment={shipment} />
      </Section>
      {status === "YOLDA" && (
        <Section title="Canlı takip">
          <LiveTracking shipmentId={id} origin={cityLocation(load.originCity as TurkishCity)} destination={cityLocation(load.destinationCity as TurkishCity)} />
        </Section>
      )}
    </>
  );
}

/** Ekranda hangi işlemlerin sunulacağı; asıl yetki denetimi API'dedir. */
function visibleSections({ status, load, carrier }: ShipmentDto, user: { id: string; role: Role }) {
  const isAdmin = user.role === "ADMIN";
  const isCarrier = user.id === carrier.id;
  const isActive = status === "ESLESTI" || status === "YOLDA";
  return {
    isAdmin,
    shipperPanel: user.id === load.shipper.id && isActive,
    start: isCarrier && status === "ESLESTI",
    carrierActions: isCarrier && status === "YOLDA",
    review: !isAdmin && status !== "ESLESTI" && status !== "IPTAL_EDILDI",
    cancel: status === "ESLESTI" || (isAdmin && status === "YOLDA"),
  };
}

export default async function ShipmentPage({ params }: Readonly<PageProps<"/shipments/[id]">>) {
  const { id } = await params;
  const user = await requirePageUser(undefined, `/shipments/${id}`);
  const shipment = await orNotFound(getShipment(user, id));
  const { status, load } = shipment;
  const show = visibleSections(shipment, user);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title={`${load.originCity} → ${load.destinationCity}`}
        description={`Sevkiyat · İlan no: #${load.listingNo}`}
        actions={<StatusBadge status={status} />}
      />
      <Summary shipment={shipment} />
      {show.shipperPanel && <ShipperPanel shipment={shipment} />}
      {show.start && <StartButton shipmentId={id} />}
      {show.carrierActions && <CarrierActions shipment={shipment} />}
      <DelayList delays={shipment.delays} />
      {show.review && <ReviewSection shipment={shipment} userId={user.id} />}
      {show.cancel && (
        <Section title={show.isAdmin ? "Acil iptal" : "Sevkiyatı iptal et"}>
          <CancelForm shipmentId={id} />
        </Section>
      )}
    </div>
  );
}
