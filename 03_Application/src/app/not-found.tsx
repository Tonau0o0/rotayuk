import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-semibold">Sayfa bulunamadı</h1>
      <p className="mt-2 text-sm text-muted-foreground">Aradığınız sayfa ya da ilan mevcut değil.</p>
      <Button asChild className="mt-6">
        <Link href="/listings">İlanlara dön</Link>
      </Button>
    </div>
  );
}
