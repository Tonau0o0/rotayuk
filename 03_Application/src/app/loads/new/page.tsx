import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requirePageUser } from "@/server/session";
import { LoadForm } from "../load-form";

export const metadata: Metadata = { title: "Yeni yük ilanı" };

export default async function NewLoadPage() {
  await requirePageUser(["SHIPPER"], "/loads/new");
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Yeni yük ilanı" description="Yük bilgilerini ve zorunlu araç şartlarını girin." />
      <Card>
        <CardContent>
          <LoadForm />
        </CardContent>
      </Card>
    </div>
  );
}
