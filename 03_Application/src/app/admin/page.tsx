import type { Metadata } from "next";
import Link from "next/link";
import { ApiActionButton } from "@/components/api-action-button";
import { VerificationBadge } from "@/components/badges";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTons } from "@/lib/format";
import { BODY_TYPE_LABELS, RADAR_TYPE_LABELS, ROLE_LABELS } from "@/lib/labels";
import { getAdminOverview } from "@/server/services/admin-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Yönetim" };

type Overview = Awaited<ReturnType<typeof getAdminOverview>>;

function DecisionButtons({ url, current }: Readonly<{ url: string; current?: string }>) {
  return (
    <div className="flex gap-1">
      {current !== "VERIFIED" && (
        <ApiActionButton size="sm" method="PATCH" url={url} body={{ status: "VERIFIED" }} successText="Doğrulandı.">
          Doğrula
        </ApiActionButton>
      )}
      {current !== "REJECTED" && (
        <ApiActionButton size="sm" variant="outline" method="PATCH" url={url} body={{ status: "REJECTED" }} successText="Reddedildi.">
          Reddet
        </ApiActionButton>
      )}
    </div>
  );
}

function AdminTable({ title, columns, children }: Readonly<{ title: string; columns: string[]; children: React.ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c}>{c}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function VehicleRow({ vehicle: v }: Readonly<{ vehicle: Overview["vehicles"][number] }>) {
  return (
    <TableRow data-testid="admin-vehicle">
      <TableCell className="font-medium">{v.plate}</TableCell>
      <TableCell>{v.carrierName}</TableCell>
      <TableCell>
        {BODY_TYPE_LABELS[v.bodyType]} · {formatTons(v.maxTonnage)}
      </TableCell>
      <TableCell>{v.documentNo}</TableCell>
      <TableCell>
        <VerificationBadge status={v.verificationStatus} />
      </TableCell>
      <TableCell>
        <DecisionButtons url={`/api/admin/vehicles/${v.id}`} current={v.verificationStatus} />
      </TableCell>
    </TableRow>
  );
}

function UserRow({ user: u, isSelf }: Readonly<{ user: Overview["users"][number]; isSelf: boolean }>) {
  return (
    <TableRow>
      <TableCell className="font-medium">{u.name}</TableCell>
      <TableCell>{u.email}</TableCell>
      <TableCell>{ROLE_LABELS[u.role]}</TableCell>
      <TableCell>{u.isActive ? "Aktif" : "Pasif"}</TableCell>
      <TableCell>
        {!isSelf && (
          <ApiActionButton
            size="sm"
            variant="outline"
            method="PATCH"
            url={`/api/admin/users/${u.id}`}
            body={{ isActive: !u.isActive }}
            successText="Kullanıcı güncellendi."
          >
            {u.isActive ? "Pasifleştir" : "Etkinleştir"}
          </ApiActionButton>
        )}
      </TableCell>
    </TableRow>
  );
}

export default async function AdminPage() {
  const admin = await requirePageUser(["ADMIN"], "/admin");
  const { vehicles, users, radarReports } = await getAdminOverview();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Yönetim"
        description="Araç belgeleri, topluluk radar bildirimleri ve kullanıcılar."
        actions={
          <Button asChild variant="outline">
            <Link href="/shipments">Sevkiyatlar ve acil iptal</Link>
          </Button>
        }
      />
      <AdminTable title="Araç doğrulama" columns={["Plaka", "Taşıyıcı", "Araç", "SRC/K1", "Durum", "İşlem"]}>
        {vehicles.map((v) => (
          <VehicleRow key={v.id} vehicle={v} />
        ))}
      </AdminTable>
      <AdminTable title={`Bekleyen radar bildirimleri (${radarReports.length})`} columns={["Tür", "Konum", "Açıklama", "Bildiren", "İşlem"]}>
        {radarReports.map((r) => (
          <TableRow key={r.id}>
            <TableCell>{RADAR_TYPE_LABELS[r.type]}</TableCell>
            <TableCell>
              {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
            </TableCell>
            <TableCell>{r.description ?? "–"}</TableCell>
            <TableCell>{r.reportedBy}</TableCell>
            <TableCell>
              <DecisionButtons url={`/api/admin/radar-points/${r.id}`} />
            </TableCell>
          </TableRow>
        ))}
      </AdminTable>
      <AdminTable title="Kullanıcılar" columns={["Ad", "E-posta", "Rol", "Durum", "İşlem"]}>
        {users.map((u) => (
          <UserRow key={u.id} user={u} isSelf={u.id === admin.id} />
        ))}
      </AdminTable>
    </div>
  );
}
