import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { CitySelect } from "@/components/city-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { CARGO_TYPES } from "@/lib/domain/types";
import { todayInTurkey } from "@/lib/format";
import { CARGO_TYPE_LABELS } from "@/lib/labels";
import type { ListingSearchInput } from "@/lib/validation/schemas";

/**
 * Plain GET form → /listings?from=&to=&date=&minVolume=&minWeight=&cargoType=
 * No client JS required; the URL is the single source of truth for filters.
 */
export function ListingSearchForm({ values = {}, compact = false }: {
  values?: ListingSearchInput;
  compact?: boolean;
}) {
  return (
    <form action="/listings" method="get" className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-1.5">
          <Label htmlFor="from">Nereden</Label>
          <CitySelect id="from" name="from" defaultValue={values.from ?? ""} placeholder="Tüm şehirler" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="to">Nereye</Label>
          <CitySelect id="to" name="to" defaultValue={values.to ?? ""} placeholder="Tüm şehirler" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="date">Tarih</Label>
          <Input id="date" name="date" type="date" min={todayInTurkey()} defaultValue={values.date ?? ""} />
        </div>
        {!compact && (
          <div className="grid gap-1.5">
            <Label htmlFor="cargoType">Yük tipi</Label>
            <NativeSelect id="cargoType" name="cargoType" defaultValue={values.cargoType ?? ""} className="w-full">
              <NativeSelectOption value="">Hepsi</NativeSelectOption>
              {CARGO_TYPES.map((t) => (
                <NativeSelectOption key={t} value={t}>
                  {CARGO_TYPE_LABELS[t]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
        {!compact && (
          <div className="grid gap-1.5">
            <Label htmlFor="minVolume">Yükünüzün hacmi (m³)</Label>
            <Input
              id="minVolume"
              name="minVolume"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              placeholder="örn. 2.5"
              defaultValue={values.minVolume ?? ""}
            />
          </div>
        )}
        {!compact && (
          <div className="grid gap-1.5">
            <Label htmlFor="minWeight">Yükünüzün ağırlığı (kg)</Label>
            <Input
              id="minWeight"
              name="minWeight"
              type="number"
              inputMode="numeric"
              step="1"
              min="1"
              placeholder="örn. 400"
              defaultValue={values.minWeight ?? ""}
            />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" className="px-5">
          <SearchIcon /> Boş kapasite ara
        </Button>
        {!compact && (
          <Button asChild variant="ghost" size="lg">
            <Link href="/listings">Filtreleri temizle</Link>
          </Button>
        )}
      </div>
    </form>
  );
}
