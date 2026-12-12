import { MapPinnedIcon, RouteIcon, TruckIcon } from "lucide-react";
import Link from "next/link";
import { homePathForRole } from "@/auth.config";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/server/session";

const FEATURES = [
  { icon: TruckIcon, title: "Uyumluluk kontrollü eşleşme", text: "Tonaj, kasa tipi, soğuk zincir ve ADR şartları teklif anında denetlenir." },
  { icon: RouteIcon, title: "Mola duraklı akıllı rota", text: "1,0–4,5 saatlik mola aralığına göre konaklama noktaları ve radar uyarıları." },
  { icon: MapPinnedIcon, title: "Canlı takip ve kodlu teslim", text: "Konum yalnızca yoldayken yük sahibine açılır; teslimat 6 haneli kodla onaylanır." },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl bg-background p-6 ring-1 ring-foreground/10 sm:p-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Yükünüz doğru araçla, güvenle yolda.</h1>
        <p className="max-w-2xl text-muted-foreground">
          RotaYük, yük sahipleri ile taşıyıcıları çift yönlü ilanlarla buluşturur; eşleşmeden teslimata kadar tüm süreci izlenebilir kılar.
        </p>
        <div className="flex flex-wrap gap-2">
          {user ? (
            <Button asChild size="lg">
              <Link href={homePathForRole(user.role)}>Panelime git</Link>
            </Button>
          ) : (
            <>
              <Button asChild size="lg">
                <Link href="/register?role=SHIPPER">Yük sahibi olarak kaydol</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/register?role=CARRIER">Taşıyıcı olarak kaydol</Link>
              </Button>
            </>
          )}
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.title}>
            <CardContent className="space-y-2">
              <f.icon className="size-6 text-primary" />
              <h2 className="font-medium">{f.title}</h2>
              <p className="text-sm text-muted-foreground">{f.text}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
