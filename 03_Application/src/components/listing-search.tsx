import { SearchIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { z } from "zod";
import { CitySelect } from "@/components/city-select";
import { EnumSelect } from "@/components/enum-select";
import { EmptyState } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BODY_TYPE_LABELS } from "@/lib/labels";
import { listingFilterSchema, type ListingFilter } from "@/lib/validation/schemas";
import type { Page } from "@/server/services/listing-filter";

/** FR-05: URL tek doğruluk kaynağıdır; form JavaScript olmadan da çalışan bir GET formudur. */

type RawFilter = Record<string, string>;

export type SearchState = { raw: RawFilter } & ({ filter: ListingFilter; error?: never } | { filter?: never; error: string });

export function parseSearch(params: Record<string, string | string[] | undefined>): SearchState {
  const raw = Object.fromEntries(Object.entries(params).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
  const parsed = listingFilterSchema.safeParse(raw);
  return parsed.success ? { raw, filter: parsed.data } : { raw, error: z.prettifyError(parsed.error).split("\n")[0].replace(/^✖ /, "") };
}

const RATINGS = [1, 2, 3, 4, 5].reduce<Record<string, string>>((all, n) => ({ ...all, [n]: `${n} ve üzeri` }), {});

function FilterField({ id, label, children }: Readonly<{ id: string; label: string; children: ReactNode }>) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function FilterForm({ action, raw }: Readonly<{ action: string; raw: RawFilter }>) {
  return (
    <Card>
      <CardContent>
        {/* BUG-03: key, adres değişince alanların yeni filtre değerleriyle baştan kurulmasını sağlar. */}
        <form key={JSON.stringify(raw)} action={action} method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField id="from" label="Çıkış ili">
            <CitySelect id="from" name="from" defaultValue={raw.from ?? ""} placeholder="Tümü" />
          </FilterField>
          <FilterField id="to" label="Varış ili">
            <CitySelect id="to" name="to" defaultValue={raw.to ?? ""} placeholder="Tümü" />
          </FilterField>
          <FilterField id="bodyType" label="Kasa tipi">
            <EnumSelect id="bodyType" name="bodyType" labels={BODY_TYPE_LABELS} placeholder="Tümü" defaultValue={raw.bodyType ?? ""} />
          </FilterField>
          <FilterField id="minRating" label="Min. puan">
            <EnumSelect id="minRating" name="minRating" labels={RATINGS} placeholder="Tümü" defaultValue={raw.minRating ?? ""} />
          </FilterField>
          <FilterField id="minTon" label="En az tonaj">
            <Input id="minTon" name="minTon" type="number" min={1} max={40} step={0.1} defaultValue={raw.minTon} />
          </FilterField>
          <FilterField id="maxTon" label="En çok tonaj">
            <Input id="maxTon" name="maxTon" type="number" min={1} max={40} step={0.1} defaultValue={raw.maxTon} />
          </FilterField>
          <FilterField id="dateFrom" label="Tarih (başlangıç)">
            <Input id="dateFrom" name="dateFrom" type="date" defaultValue={raw.dateFrom} />
          </FilterField>
          <FilterField id="dateTo" label="Tarih (bitiş)">
            <Input id="dateTo" name="dateTo" type="date" defaultValue={raw.dateTo} />
          </FilterField>
          <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="coldChain" defaultChecked={Boolean(raw.coldChain)} /> Soğuk zincir
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="adr" defaultChecked={Boolean(raw.adr)} /> ADR
            </label>
            <div className="ml-auto flex gap-2">
              <Button asChild variant="ghost">
                <Link href={action}>Filtreleri temizle</Link>
              </Button>
              <Button type="submit">
                <SearchIcon /> Filtrele
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Pagination({ action, raw, page }: Readonly<{ action: string; raw: RawFilter; page: Page<unknown> }>) {
  if (page.pageCount <= 1) return null;
  const href = (n: number) => `${action}?${new URLSearchParams({ ...raw, page: String(n) })}`;
  return (
    <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Sayfalama">
      {page.page > 1 && <Link href={href(page.page - 1)}>← Önceki</Link>}
      <span>
        Sayfa {page.page} / {page.pageCount}
      </span>
      {page.page < page.pageCount && <Link href={href(page.page + 1)}>Sonraki →</Link>}
    </nav>
  );
}

interface ListingSearchProps<T extends { id: string }> {
  action: string;
  state: SearchState;
  result: Page<T> | null;
  renderItem: (item: T) => ReactNode;
}

export function ListingSearch<T extends { id: string }>({ action, state, result, renderItem }: Readonly<ListingSearchProps<T>>) {
  return (
    <div className="space-y-4">
      <FilterForm action={action} raw={state.raw} />
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {result?.total === 0 && (
        <EmptyState title="Kriterlerinize uygun ilan bulunamadı">
          <Button asChild variant="outline" size="sm">
            <Link href={action}>Filtreleri temizle</Link>
          </Button>
        </EmptyState>
      )}
      {result && result.total > 0 && (
        <>
          <p className="text-sm text-muted-foreground" data-testid="result-count">
            {result.total} ilan bulundu
          </p>
          <div className="grid gap-3">{result.items.map(renderItem)}</div>
          <Pagination action={action} raw={state.raw} page={result} />
        </>
      )}
    </div>
  );
}
