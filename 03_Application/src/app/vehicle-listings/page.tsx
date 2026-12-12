import type { Metadata } from "next";
import { VehicleListingCard } from "@/components/listing-cards";
import { ListingSearch, parseSearch } from "@/components/listing-search";
import { PageHeader } from "@/components/page-header";
import { searchVehicleListings } from "@/server/services/vehicle-listing-service";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Boş araç ilanları" };

export default async function VehicleListingsPage({ searchParams }: Readonly<PageProps<"/vehicle-listings">>) {
  await requirePageUser(undefined, "/vehicle-listings");
  const state = parseSearch(await searchParams);
  const result = state.filter ? await searchVehicleListings(state.filter) : null;
  return (
    <>
      <PageHeader title="Boş araç ilanları" description="Yükünüze uygun boş araçları filtreleyin." />
      <ListingSearch action="/vehicle-listings" state={state} result={result} renderItem={(l) => <VehicleListingCard key={l.id} listing={l} />} />
    </>
  );
}
