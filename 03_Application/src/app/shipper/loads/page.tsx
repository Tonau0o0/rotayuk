import type { Metadata } from "next";
import Link from "next/link";
import { LoadCard } from "@/components/listing-cards";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { listOwnLoads } from "@/server/services/load-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Yük ilanlarım" };

export default async function OwnLoadsPage() {
  const user = await requirePageUser(["SHIPPER"], "/shipper/loads");
  const loads = await listOwnLoads(user.id);
  return (
    <>
      <PageHeader
        title="Yük ilanlarım"
        actions={
          <Button asChild>
            <Link href="/loads/new">Yeni yük ilanı</Link>
          </Button>
        }
      />
      {loads.length === 0 ? (
        <EmptyState title="Henüz yük ilanınız yok." />
      ) : (
        <div className="grid gap-3">
          {loads.map((load) => (
            <div key={load.id}>
              <LoadCard load={load} />
              {load.pendingOffers > 0 && (
                <Link href="/offers" className="mt-1 ml-4 inline-block text-sm font-medium text-primary hover:underline">
                  {load.pendingOffers} bekleyen teklif / talep →
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
