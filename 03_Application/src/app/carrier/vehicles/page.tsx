import type { Metadata } from "next";
import Link from "next/link";
import { VehicleSummary } from "@/components/listing-cards";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listVehicles } from "@/server/services/vehicle-service";
import { requirePageUser } from "@/server/session";
import { VehicleForm } from "./vehicle-form";

export const metadata: Metadata = { title: "Araçlarım" };

export default async function VehiclesPage({ searchParams }: Readonly<PageProps<"/carrier/vehicles">>) {
  const user = await requirePageUser(["CARRIER"], "/carrier/vehicles");
  const [vehicles, { edit }] = await Promise.all([listVehicles(user.id), searchParams]);
  const editing = vehicles.find((v) => v.id === edit);

  return (
    <div className="space-y-6">
      <PageHeader title="Araçlarım" description="Araç bilgisi değişince belgeler yeniden doğrulama bekler." />
      {vehicles.length === 0 ? (
        <EmptyState title="Henüz araç eklemediniz." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {vehicles.map((v) => (
            <Card key={v.id} data-testid="vehicle-card">
              <CardContent className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="font-semibold">{v.plate}</p>
                  <VehicleSummary vehicle={v} />
                  <p className="text-xs text-muted-foreground">Belge: {v.documentNo}</p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/carrier/vehicles?edit=${v.id}`}>Düzenle</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{editing ? `${editing.plate} aracını düzenle` : "Yeni araç"}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* key: kayıt sonrası form temizlenir, düzenlemeye geçince doldurulur */}
          <VehicleForm key={editing?.id ?? `new-${vehicles.length}`} vehicle={editing} />
        </CardContent>
      </Card>
    </div>
  );
}
