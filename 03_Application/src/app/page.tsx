import { ArrowRightIcon, CheckCircle2Icon, PackageSearchIcon, TruckIcon } from "lucide-react";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { ListingSearchForm } from "@/components/listing-search-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { searchListings } from "@/server/services/listing-service";
import { getCurrentUser } from "@/server/session";

const STEPS = [
  { title: "Taşıyıcı boş alanı ilan eder", text: "Rota, tarih, boş hacim (m³), boş ağırlık (kg) ve fiyat." },
  { title: "Yük sahibi arar ve talep gönderir", text: "Sonuçlar rota, tarih, kapasite, fiyat ve puana göre sıralanır." },
  { title: "Taşıyıcı onaylar, yük yola çıkar", text: "Onaylanan yük kapasiteden düşer; durum adım adım takip edilir." },
];

export default async function HomePage() {
  const [user, upcoming] = await Promise.all([getCurrentUser(), searchListings({})]);

  return (
    <div className="space-y-10">
      <section className="grid gap-6 rounded-2xl bg-background p-6 ring-1 ring-foreground/10 sm:p-10">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Yarı boş giden araçlar, <span className="text-primary">yükünüzü bekliyor.</span>
          </h1>
          <p className="text-muted-foreground">
            Taşıyıcılar araçlarındaki boş alanı ilan eder, siz rezerve edersiniz. Boş dönüşler azalır, taşıma ucuzlar.
          </p>
        </div>
        <ListingSearchForm compact />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <Card key={s.title}>
            <CardContent className="space-y-1.5">
              <div className="flex items-center gap-2 font-medium">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  {i + 1}
                </span>
                {s.title}
              </div>
              <p className="text-sm text-muted-foreground">{s.text}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {!user && (
        <section className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex h-full flex-col gap-3">
              <TruckIcon className="size-6 text-primary" />
              <div className="font-semibold">Taşıyıcı mısınız?</div>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li className="flex gap-2"><CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" /> Boş dönüşlerden ek gelir</li>
                <li className="flex gap-2"><CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" /> Talepleri siz onaylarsınız</li>
              </ul>
              <Button asChild className="mt-auto w-fit">
                <Link href="/register?role=CARRIER">Taşıyıcı olarak kaydol</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex h-full flex-col gap-3">
              <PackageSearchIcon className="size-6 text-primary" />
              <div className="font-semibold">Yükünüz mü var?</div>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li className="flex gap-2"><CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" /> Komple araç kiralamadan taşıyın</li>
                <li className="flex gap-2"><CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" /> Durumu adım adım takip edin</li>
              </ul>
              <Button asChild variant="outline" className="mt-auto w-fit">
                <Link href="/register?role=SHIPPER">Yük sahibi olarak kaydol</Link>
              </Button>
            </CardContent>
          </Card>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Yaklaşan boş kapasiteler</h2>
          <Button asChild variant="link" size="sm">
            <Link href="/listings">
              Tümünü gör <ArrowRightIcon />
            </Link>
          </Button>
        </div>
        <div className="grid gap-3">
          {upcoming.slice(0, 3).map((r) => (
            <ListingCard key={r.listing.id} listing={r.listing} />
          ))}
          {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Şu anda aktif ilan yok.</p>}
        </div>
      </section>
    </div>
  );
}
