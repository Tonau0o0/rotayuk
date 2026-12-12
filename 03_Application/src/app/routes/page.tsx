import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requirePageUser } from "@/server/session";
import { RoutePlanner } from "./route-planner";

export const metadata: Metadata = { title: "Akıllı rota" };

export default async function RoutesPage() {
  await requirePageUser(["CARRIER"], "/routes");
  return (
    <>
      <PageHeader title="Akıllı rota" description="Mola duraklarını ve güzergâh üzerindeki radar/çevirme noktalarını planlayın." />
      <RoutePlanner />
    </>
  );
}
