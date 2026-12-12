import type { Metadata } from "next";
import { ListingCard } from "@/components/listing-card";
import { ListingSearchForm } from "@/components/listing-search-form";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { listingSearchSchema } from "@/lib/validation/schemas";
import { searchListings, SEARCH_WINDOW } from "@/server/services/listing-service";

export const metadata: Metadata = { title: "İlan ara" };

export default async function ListingsPage({ searchParams }: PageProps<"/listings">) {
  const raw = await searchParams;
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const query = listingSearchSchema.parse(flat);
  const results = await searchListings(query);
  const hasCargoSize = Boolean(query.minVolume && query.minWeight);

  return (
    <div>
      <PageHeader
        title="Boş kapasite ilanları"
        description="Sonuçlar eşleşme skoruna göre sıralanır: rota, tarih yakınlığı, kapasite uyumu, fiyat ve taşıyıcı puanı."
      />

      <Card className="mb-6">
        <CardContent>
          <ListingSearchForm values={query} />
          {query.date && (
            <p className="mt-3 text-xs text-muted-foreground">
              Seçilen tarihin {SEARCH_WINDOW.daysBefore} gün öncesinden {SEARCH_WINDOW.daysAfter} gün sonrasına kadar
              kalkan ilanlar gösterilir; tarihe yakın olanlar daha yüksek skor alır.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="mb-3 text-sm text-muted-foreground">{results.length} ilan bulundu</div>

      {results.length === 0 ? (
        <EmptyState title="Kriterlerinize uyan aktif ilan bulunamadı.">
          Tarih aralığını genişletmeyi ya da şehir filtrelerini kaldırmayı deneyin.
        </EmptyState>
      ) : (
        <div className="grid gap-3">
          {results.map((r) => (
            <ListingCard
              key={r.listing.id}
              listing={r.listing}
              score={r.score}
              breakdown={r.breakdown}
              estimatedCost={hasCargoSize ? r.estimatedCost : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
