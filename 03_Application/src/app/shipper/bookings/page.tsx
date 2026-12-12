import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { BookingCard } from "@/components/booking/booking-card";
import { ReviewDialog } from "@/components/booking/booking-dialogs";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import type { BookingDto } from "@/server/dto";
import { listBookings } from "@/server/services/booking-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Rezervasyonlarım" };

function ShipperActions({ booking }: { booking: BookingDto }) {
  return (
    <>
      {(booking.status === "PENDING" || booking.status === "APPROVED") && (
        <ApiActionButton
          size="sm"
          variant="outline"
          url={`/api/bookings/${booking.id}/cancel`}
          confirmText="Rezervasyonu iptal etmek istediğinize emin misiniz?"
          successText="Rezervasyon iptal edildi."
        >
          İptal et
        </ApiActionButton>
      )}
      {booking.status === "DELIVERED" && !booking.reviewedByViewer && (
        <ReviewDialog bookingId={booking.id} carrierName={booking.listing?.carrier?.name ?? "Taşıyıcı"} />
      )}
    </>
  );
}

export default async function ShipperBookingsPage() {
  const user = await requirePageUser(["SHIPPER"], "/shipper/bookings");
  const bookings = await listBookings(user);
  const active = bookings.filter((b) => !["DELIVERED", "REJECTED", "CANCELLED"].includes(b.status));
  const past = bookings.filter((b) => ["DELIVERED", "REJECTED", "CANCELLED"].includes(b.status));

  return (
    <div>
      <PageHeader
        title="Rezervasyonlarım"
        description="Talepleriniz taşıyıcı onayına kadar beklemede kalır. Durumu buradan takip edin."
        actions={
          <Button asChild>
            <Link href="/listings">Yeni ilan ara</Link>
          </Button>
        }
      />

      {bookings.length === 0 ? (
        <EmptyState title="Henüz rezervasyonunuz yok.">
          <Link href="/listings" className="text-primary underline-offset-4 hover:underline">
            Boş kapasite ilanlarına göz atın
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {[
            { title: "Devam eden", items: active },
            { title: "Geçmiş", items: past },
          ].map(
            (group) =>
              group.items.length > 0 && (
                <section key={group.title} className="space-y-3">
                  <h2 className="text-sm font-semibold text-muted-foreground">
                    {group.title} ({group.items.length})
                  </h2>
                  {group.items.map((b) => (
                    <BookingCard key={b.id} booking={b} perspective="SHIPPER" actions={<ShipperActions booking={b} />} />
                  ))}
                </section>
              ),
          )}
        </div>
      )}
    </div>
  );
}
