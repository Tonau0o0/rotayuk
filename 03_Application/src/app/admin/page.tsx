import { CarrierLink } from "@/components/carrier-link";
import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { PageHeader } from "@/components/page-header";
import { BookingStatusBadge, ListingStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime, formatNumber, formatVolume, formatWeight } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/labels";
import { getAdminStats, listAllListings, listRecentBookings, listUsers } from "@/server/services/admin-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Yönetim paneli" };

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-semibold tabular-nums">{value}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

export default async function AdminPage() {
  const admin = await requirePageUser(["ADMIN"], "/admin");
  const [stats, users, listings, bookings] = await Promise.all([
    getAdminStats(),
    listUsers(),
    listAllListings(),
    listRecentBookings(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader title="Yönetim paneli" description="Kullanıcıları, ilanları ve rezervasyonları yönetin." />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Taşıyıcı" value={stats.users.carriers} />
        <Stat label="Yük sahibi" value={stats.users.shippers} hint={`${stats.users.inactive} pasif hesap`} />
        <Stat label="Aktif ilan" value={stats.listings.active} hint={`${stats.listings.full} dolu · ${stats.listings.total} toplam`} />
        <Stat
          label="Bekleyen talep"
          value={stats.bookings.pending}
          hint={`${stats.bookings.inProgress} aktif · ${stats.bookings.delivered} teslim`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Kullanıcılar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Ad</TableHead>
                <TableHead>E-posta</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Puan</TableHead>
                <TableHead>Kayıt</TableHead>
                <TableHead className="pr-4 text-right">Durum</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="pl-4 font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>{ROLE_LABELS[u.role]}</TableCell>
                  <TableCell className="tabular-nums">
                    {u.role === "CARRIER" && u.ratingCount > 0 ? `${formatNumber(u.ratingAvg)} (${u.ratingCount})` : "—"}
                  </TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="pr-4 text-right">
                    {u.role === "ADMIN" || u.id === admin.id ? (
                      <Badge variant="secondary">Yönetici</Badge>
                    ) : (
                      <ApiActionButton
                        size="xs"
                        variant={u.isActive ? "outline" : "default"}
                        url={`/api/admin/users/${u.id}`}
                        method="PATCH"
                        body={{ isActive: !u.isActive }}
                        confirmText={u.isActive ? `${u.name} hesabı pasifleştirilsin mi?` : undefined}
                        successText={u.isActive ? "Hesap pasifleştirildi." : "Hesap etkinleştirildi."}
                      >
                        {u.isActive ? "Pasifleştir" : "Etkinleştir"}
                      </ApiActionButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>İlanlar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Rota</TableHead>
                <TableHead>Taşıyıcı</TableHead>
                <TableHead>Kalkış</TableHead>
                <TableHead className="text-right">Kalan</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead className="pr-4 text-right">İşlem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listings.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="pl-4 font-medium">
                    <Link href={`/listings/${l.id}`} className="hover:underline">
                      {l.originCity} → {l.destinationCity}
                    </Link>
                  </TableCell>
                  <TableCell>{l.carrier && <CarrierLink carrier={l.carrier} />}</TableCell>
                  <TableCell>{formatDateTime(l.departureAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatVolume(l.remainingVolumeM3)} · {formatWeight(l.remainingWeightKg)}
                  </TableCell>
                  <TableCell>
                    <ListingStatusBadge status={l.status} />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {(l.status === "ACTIVE" || l.status === "FULL" || l.status === "INACTIVE") && (
                      <ApiActionButton
                        size="xs"
                        variant="destructive"
                        url={`/api/listings/${l.id}`}
                        method="PATCH"
                        body={{ status: "CANCELLED" }}
                        confirmText="Bu ilan iptal edilsin mi? Bekleyen talepler reddedilecek."
                        successText="İlan iptal edildi."
                      >
                        İptal et
                      </ApiActionButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Son rezervasyonlar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Rota</TableHead>
                <TableHead>Yük sahibi</TableHead>
                <TableHead className="text-right">Yük</TableHead>
                <TableHead>Tarih</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead className="pr-4 text-right">İşlem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="pl-4">
                    {b.listing?.originCity} → {b.listing?.destinationCity}
                  </TableCell>
                  <TableCell>{b.shipper?.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatVolume(b.volumeM3)} · {formatWeight(b.weightKg)}
                  </TableCell>
                  <TableCell>{formatDateTime(b.createdAt)}</TableCell>
                  <TableCell>
                    <BookingStatusBadge status={b.status} />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {(b.status === "PENDING" || b.status === "APPROVED") && (
                      <ApiActionButton
                        size="xs"
                        variant="outline"
                        url={`/api/bookings/${b.id}/cancel`}
                        confirmText="Bu rezervasyon iptal edilsin mi?"
                        successText="Rezervasyon iptal edildi."
                      >
                        İptal et
                      </ApiActionButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
