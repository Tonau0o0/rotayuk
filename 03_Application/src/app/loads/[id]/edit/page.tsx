import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { orNotFound } from "@/server/page-data";
import { getLoad } from "@/server/services/load-service";
import { requirePageUser } from "@/server/session";
import { LoadForm } from "../../load-form";

export const metadata: Metadata = { title: "Taslağı düzenle" };

export default async function EditLoadPage({ params }: Readonly<PageProps<"/loads/[id]/edit">>) {
  const user = await requirePageUser(["SHIPPER"]);
  const load = await orNotFound(getLoad(user, (await params).id));
  if (load.status !== "TASLAK") notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Taslağı düzenle" />
      <Card>
        <CardContent>
          <LoadForm load={load} />
        </CardContent>
      </Card>
    </div>
  );
}
