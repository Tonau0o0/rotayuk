"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { VEHICLE_TYPES } from "@/lib/domain/types";
import { VEHICLE_TYPE_LABELS } from "@/lib/labels";

const optionalInt = (v: FormDataEntryValue | null) => (v && String(v).trim() ? Number(v) : undefined);

export function VehicleForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await apiFetch("/api/vehicles", {
        method: "POST",
        body: {
          plate: form.get("plate"),
          type: form.get("type"),
          totalVolumeM3: Number(form.get("totalVolumeM3")),
          maxWeightKg: Number(form.get("maxWeightKg")),
          lengthCm: optionalInt(form.get("lengthCm")),
          widthCm: optionalInt(form.get("widthCm")),
          heightCm: optionalInt(form.get("heightCm")),
        },
      });
      toast.success("Araç eklendi.");
      formRef.current?.reset();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="plate">Plaka</Label>
        <Input id="plate" name="plate" placeholder="34 ABC 123" required autoCapitalize="characters" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="type">Araç tipi</Label>
        <NativeSelect id="type" name="type" required className="w-full" defaultValue="TRUCK">
          {VEHICLE_TYPES.map((t) => (
            <NativeSelectOption key={t} value={t}>
              {VEHICLE_TYPE_LABELS[t]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="totalVolumeM3">Toplam hacim (m³)</Label>
          <Input id="totalVolumeM3" name="totalVolumeM3" type="number" step="0.01" min="0.01" required inputMode="decimal" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="maxWeightKg">Maks. ağırlık (kg)</Label>
          <Input id="maxWeightKg" name="maxWeightKg" type="number" step="1" min="1" required inputMode="numeric" />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label>Kasa ölçüleri (cm, opsiyonel)</Label>
        <div className="grid grid-cols-3 gap-2">
          <Input name="lengthCm" type="number" min="1" step="1" placeholder="Uzunluk" aria-label="Uzunluk (cm)" />
          <Input name="widthCm" type="number" min="1" step="1" placeholder="Genişlik" aria-label="Genişlik (cm)" />
          <Input name="heightCm" type="number" min="1" step="1" placeholder="Yükseklik" aria-label="Yükseklik (cm)" />
        </div>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Kaydediliyor..." : "Aracı ekle"}
      </Button>
    </form>
  );
}
