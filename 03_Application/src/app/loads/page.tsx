import type { Metadata } from "next";
import { LoadCard } from "@/components/listing-cards";
import { ListingSearch, parseSearch } from "@/components/listing-search";
import { PageHeader } from "@/components/page-header";
import { searchLoads } from "@/server/services/load-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Yük ilanları" };

export default async function LoadsPage({ searchParams }: Readonly<PageProps<"/loads">>) {
  await requirePageUser(undefined, "/loads");
  const state = parseSearch(await searchParams);
  const result = state.filter ? await searchLoads(state.filter) : null;
  return (
    <>
      <PageHeader title="Yük ilanları" description="Aracınıza uygun açık yükleri filtreleyin." />
      <ListingSearch action="/loads" state={state} result={result} renderItem={(load) => <LoadCard key={load.id} load={load} />} />
    </>
  );
}
