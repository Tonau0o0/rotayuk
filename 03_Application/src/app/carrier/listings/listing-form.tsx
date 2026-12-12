"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { CARGO_TYPES, PRICE_TYPES, type CargoType } from "@/lib/domain/types";
import { formatVolume, formatWeight } from "@/lib/format";
import { CARGO_TYPE_LABELS, PRICE_TYPE_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/labels";
import type { VehicleDto } from "@/server/dto";

/** datetime-local value (browser local time) → ISO string with offset. */
const toIso = (value: FormDataEntryValue | null) => (value ? new Date(String(value)).toISOString() : undefined);

function localDateTimeMin(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function ListingForm({ vehicles, onDone }: { vehicles: VehicleDto[]; onDone?: () => void }) {
  const router = useRouter();
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [stops, setStops] = useState<string[]>([]);
  const [stopDraft, setStopDraft] = useState("");
  const [cargoTypes, setCargoTypes] = useState<CargoType[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vehicle = vehicles.find((v) => v.id === vehicleId);

  function addStop() {
    if (stopDraft && !stops.includes(stopDraft) && stops.length < 5) setStops([...stops, stopDraft]);
    setStopDraft("");
  }

  function toggleCargo(type: CargoType, checked: boolean) {
    setCargoTypes((prev) => (checked ? [...prev, type] : prev.filter((t) => t !== type)));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await apiFetch("/api/listings", {
        method: "POST",
        body: {
          vehicleId,
          originCity: form.get("originCity"),
          destinationCity: form.get("destinationCity"),
          stops,
          departureAt: toIso(form.get("departureAt")),
          arrivalAt: toIso(form.get("arrivalAt")),
          emptyVolumeM3: Number(form.get("emptyVolumeM3")),
          emptyWeightKg: Number(form.get("emptyWeightKg")),
          priceType: form.get("priceType"),
          price: Number(form.get("price")),
          acceptedCargoTypes: cargoTypes,
          notes: String(form.get("notes") ?? ""),
        },
      });
      toast.success("İlan yayınlandı.");
      onDone?.();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  const minDate = localDateTimeMin();

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="vehicleId">Araç</Label>
        <NativeSelect id="vehicleId" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="w-full" required>
          {vehicles.map((v) => (
            <NativeSelectOption key={v.id} value={v.id}>
              {v.plate} · {VEHICLE_TYPE_LABELS[v.type]} · {formatVolume(v.totalVolumeM3)} / {formatWeight(v.maxWeightKg)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="originCity">Çıkış şehri</Label>
          <CitySelect id="originCity" name="originCity" required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="destinationCity">Varış şehri</Label>
          <CitySelect id="destinationCity" name="destinationCity" required />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="stopDraft">Ara duraklar (opsiyonel, sırasıyla)</Label>
        <div className="flex gap-2">
          <CitySelect id="stopDraft" value={stopDraft} onChange={(e) => setStopDraft(e.target.value)} placeholder="Ara durak seçin" />
          <Button type="button" variant="outline" onClick={addStop} disabled={!stopDraft || stops.length >= 5}>
            <PlusIcon /> Ekle
          </Button>
        </div>
        {stops.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stops.map((s, i) => (
              <Badge key={s} variant="secondary" className="gap-1">
                {i + 1}. {s}
                <button type="button" onClick={() => setStops(stops.filter((x) => x !== s))} aria-label={`${s} durağını kaldır`}>
                  <XIcon className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="departureAt">Kalkış tarihi ve saati</Label>
          <Input id="departureAt" name="departureAt" type="datetime-local" min={minDate} required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="arrivalAt">Tahmini varış</Label>
          <Input id="arrivalAt" name="arrivalAt" type="datetime-local" min={minDate} required />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="emptyVolumeM3">Boş hacim (m³)</Label>
          <Input
            id="emptyVolumeM3"
            name="emptyVolumeM3"
            type="number"
            step="0.01"
            min="0.01"
            max={vehicle?.totalVolumeM3}
            inputMode="decimal"
            required
          />
          {vehicle && <p className="text-[11px] text-muted-foreground">Araç kapasitesi: {formatVolume(vehicle.totalVolumeM3)}</p>}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="emptyWeightKg">Boş ağırlık (kg)</Label>
          <Input
            id="emptyWeightKg"
            name="emptyWeightKg"
            type="number"
            step="1"
            min="1"
            max={vehicle?.maxWeightKg}
            inputMode="numeric"
            required
          />
          {vehicle && <p className="text-[11px] text-muted-foreground">Araç kapasitesi: {formatWeight(vehicle.maxWeightKg)}</p>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="priceType">Fiyat tipi</Label>
          <NativeSelect id="priceType" name="priceType" className="w-full" defaultValue="PER_M3">
            {PRICE_TYPES.map((t) => (
              <NativeSelectOption key={t} value={t}>
                {PRICE_TYPE_LABELS[t]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="price">Fiyat (₺)</Label>
          <Input id="price" name="price" type="number" step="0.01" min="0" inputMode="decimal" required />
        </div>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Kabul edilen yük tipleri</legend>
        <p className="text-[11px] text-muted-foreground">Hiçbirini seçmezseniz tüm yük tipleri kabul edilir.</p>
        <div className="grid grid-cols-2 gap-2">
          {CARGO_TYPES.map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm">
              <Checkbox checked={cargoTypes.includes(t)} onCheckedChange={(v) => toggleCargo(t, v === true)} />
              {CARGO_TYPE_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-1.5">
        <Label htmlFor="notes">Not (opsiyonel)</Label>
        <Textarea id="notes" name="notes" rows={2} maxLength={500} placeholder="Yükleme koşulları, iletişim saatleri vb." />
      </div>

      <Button type="submit" size="lg" disabled={pending || !vehicleId}>
        {pending ? "Yayınlanıyor..." : "İlanı yayınla"}
      </Button>
    </form>
  );
}
