"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { checkCapacity } from "@/lib/domain/capacity";
import { estimatePrice } from "@/lib/domain/pricing";
import { CARGO_TYPES, type CargoType } from "@/lib/domain/types";
import { formatMoney, formatVolume, formatWeight } from "@/lib/format";
import { CARGO_TYPE_LABELS } from "@/lib/labels";
import type { ListingDto } from "@/server/dto";

const optionalInt = (v: FormDataEntryValue | null) => (v && String(v).trim() ? Number(v) : undefined);

export function BookingForm({ listing }: { listing: ListingDto }) {
  const router = useRouter();
  const [volume, setVolume] = useState("");
  const [weight, setWeight] = useState("");
  const [isFragile, setIsFragile] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowedTypes: readonly CargoType[] =
    listing.acceptedCargoTypes.length > 0 ? listing.acceptedCargoTypes : CARGO_TYPES;

  const preview = useMemo(() => {
    const v = Number(volume);
    const w = Number(weight);
    if (!(v > 0) || !(w > 0)) return null;
    const cargo = { volumeM3: v, weightKg: w };
    const fit = checkCapacity({ volumeM3: listing.remainingVolumeM3, weightKg: listing.remainingWeightKg }, cargo);
    return { fits: fit.fits, price: estimatePrice(listing.priceType, listing.price, cargo) };
  }, [volume, weight, listing]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const offered = String(form.get("offeredPrice") ?? "").trim();

    setPending(true);
    try {
      await apiFetch("/api/bookings", {
        method: "POST",
        body: {
          listingId: listing.id,
          volumeM3: Number(volume),
          weightKg: Number(weight),
          cargoType: form.get("cargoType"),
          isFragile,
          lengthCm: optionalInt(form.get("lengthCm")),
          widthCm: optionalInt(form.get("widthCm")),
          heightCm: optionalInt(form.get("heightCm")),
          description: String(form.get("description") ?? ""),
          offeredPrice: offered ? Number(offered) : undefined,
        },
      });
      toast.success("Rezervasyon talebiniz gönderildi. Taşıyıcının onayını bekleyin.");
      router.push("/shipper/bookings");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="volumeM3">Hacim (m³)</Label>
          <Input
            id="volumeM3"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max={listing.remainingVolumeM3}
            required
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
          />
          <p className="text-[11px] text-muted-foreground">Kalan: {formatVolume(listing.remainingVolumeM3)}</p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="weightKg">Ağırlık (kg)</Label>
          <Input
            id="weightKg"
            type="number"
            inputMode="numeric"
            step="1"
            min="1"
            max={listing.remainingWeightKg}
            required
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <p className="text-[11px] text-muted-foreground">Kalan: {formatWeight(listing.remainingWeightKg)}</p>
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="cargoType">Yük tipi</Label>
        <NativeSelect id="cargoType" name="cargoType" required className="w-full" defaultValue={allowedTypes[0]}>
          {allowedTypes.map((t) => (
            <NativeSelectOption key={t} value={t}>
              {CARGO_TYPE_LABELS[t]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="grid gap-1.5">
        <Label>Ölçüler (cm, opsiyonel)</Label>
        <div className="grid grid-cols-3 gap-2">
          <Input name="lengthCm" type="number" min="1" step="1" placeholder="Uzunluk" aria-label="Uzunluk (cm)" />
          <Input name="widthCm" type="number" min="1" step="1" placeholder="Genişlik" aria-label="Genişlik (cm)" />
          <Input name="heightCm" type="number" min="1" step="1" placeholder="Yükseklik" aria-label="Yükseklik (cm)" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={isFragile} onCheckedChange={(v) => setIsFragile(v === true)} />
        Kırılabilir yük
      </label>

      <div className="grid gap-1.5">
        <Label htmlFor="description">Açıklama</Label>
        <Textarea id="description" name="description" rows={3} maxLength={1000} placeholder="Yükünüz hakkında kısa bilgi" />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="offeredPrice">Teklif fiyatı (₺, opsiyonel)</Label>
        <Input id="offeredPrice" name="offeredPrice" type="number" min="0" step="0.01" inputMode="decimal" />
      </div>

      {preview && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          {preview.fits ? (
            <>
              Tahmini ücret: <span className="font-semibold">{formatMoney(preview.price)}</span>
            </>
          ) : (
            <span className="text-destructive">Yükünüz bu ilanın kalan kapasitesine sığmıyor (hacim ve ağırlık birlikte yetmeli).</span>
          )}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending || (preview !== null && !preview.fits)}>
        {pending ? "Gönderiliyor..." : "Rezervasyon talebi gönder"}
      </Button>
    </form>
  );
}
