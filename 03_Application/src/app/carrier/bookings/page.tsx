import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { BookingCard } from "@/components/booking/booking-card";
import { RejectBookingDialog } from "@/components/booking/booking-dialogs";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { nextTripStatus } from "@/lib/domain/booking-status";
import type { BookingStatus } from "@/lib/domain/types";
import { TRIP_ACTION_LABELS } from "@/lib/labels";
import { bookingListQuerySchema } from "@/lib/validation/schemas";
import type { BookingDto } from "@/server/dto";
import { listBookings } from "@/server/services/booking-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Gelen talepler" };

const TABS: { key: string; label: string; statuses: BookingStatus[] }[] = [
  { key: "pending", label: "Bekleyen", statuses: ["PENDING"] },
  { key: "active", label: "Aktif sevkiyat", statuses: ["APPROVED", "LOADED", "IN_TRANSIT"] },
  { key: "done", label: "Geçmiş", statuses: ["DELIVERED", "REJECTED", "CANCELLED"] },
];

function CarrierActions({ booking }: { booking: BookingDto }) {
  const next = nextTripStatus(booking.status);
  return (
    <>
      {booking.status === "PENDING" && (
        <>
          <ApiActionButton
            size="sm"
            url={`/api/bookings/${booking.id}/approve`}
            successText="Talep onaylandı, kapasite güncellendi."
          >
            Onayla
          </ApiActionButton>
          <RejectBookingDialog bookingId={booking.id} />
        </>
      )}
      {next && (
        <ApiActionButton
          size="sm"
          variant="secondary"
          url={`/api/bookings/${booking.id}/status`}
          method="PATCH"
          body={{ status: next }}
          successText="Sevkiyat durumu güncellendi."
        >
          {TRIP_ACTION_LABELS[next]}
        </ApiActionButton>
      )}
      {booking.status === "APPROVED" && (
        <ApiActionButton
          size="sm"
          variant="ghost"
          url={`/api/bookings/${booking.id}/cancel`}
          confirmText="Onaylı rezervasyonu iptal etmek istiyor musunuz? Kapasite ilana geri eklenecek."
          successText="Rezervasyon iptal edildi."
        >
          İptal et
        </ApiActionButton>
      )}
    </>
  );
}

export default async function CarrierBookingsPage({ searchParams }: PageProps<"/carrier/bookings">) {
  const user = await requirePageUser(["CARRIER"], "/carrier/bookings");
  const params = await searchParams;
  const { listingId } = bookingListQuerySchema.parse({ listingId: params.listingId });
  const bookings = await listBookings(user, { listingId });

  return (
    <div>
      <PageHeader
        title="Gelen talepler"
        description="Onayladığınız talepler ilanın kalan kapasitesinden düşer. Kapasite dolunca ilan otomatik DOLU olur."
        actions={
          listingId ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/carrier/bookings">Tüm ilanlar</Link>
            </Button>
          ) : undefined
        }
      />

      {bookings.length === 0 ? (
        <EmptyState title="Henüz rezervasyon talebi yok." />
      ) : (
        <div className="space-y-8">
          {TABS.map((tab) => {
            const items = bookings.filter((b) => tab.statuses.includes(b.status));
            if (items.length === 0) return null;
            return (
              <section key={tab.key} className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  {tab.label} ({items.length})
                </h2>
                {items.map((b) => (
                  <BookingCard key={b.id} booking={b} perspective="CARRIER" actions={<CarrierActions booking={b} />} />
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
