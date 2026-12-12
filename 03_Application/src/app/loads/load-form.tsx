"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { EnumSelect } from "@/components/enum-select";
import { Field, FormError, numberOrUndefined, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS } from "@/lib/domain/types";
import { localInputToIso, toLocalInput } from "@/lib/format";
import { BODY_TYPE_LABELS, CARGO_TYPE_LABELS } from "@/lib/labels";
import { loadSchema } from "@/lib/validation/schemas";
import type { LoadDto } from "@/server/dto";

const { min: MIN_TEMP, max: MAX_TEMP } = LIMITS.temperatureC;

const toBody = (form: FormData) => ({
  originCity: form.get("originCity"),
  destinationCity: form.get("destinationCity"),
  cargoType: form.get("cargoType"),
  weightTons: form.get("weightTons"),
  loadingAt: localInputToIso(String(form.get("loadingAt"))),
  requiredBodyType: form.get("requiredBodyType"),
  requiresColdChain: form.has("requiresColdChain"),
  requiredTempC: numberOrUndefined(form.get("requiredTempC")),
  requiresAdr: form.has("requiresAdr"),
  notes: form.get("notes"),
  draft: form.get("intent") === "draft",
});

const EMPTY = {
  originCity: "",
  destinationCity: "",
  cargoType: undefined as string | undefined,
  weightTons: undefined as number | undefined,
  loadingAt: "",
  requiredBodyType: "",
  requiresColdChain: false,
  requiredTempC: "" as string | number,
  requiresAdr: false,
  notes: "",
};

const toFormValues = (load: LoadDto): typeof EMPTY => ({
  ...load,
  loadingAt: toLocalInput(load.loadingAt),
  requiredBodyType: load.requiredBodyType ?? "",
  requiredTempC: load.requiredTempC ?? "",
  notes: load.notes ?? "",
});

/** FR-03: yeni yük ilanı; `load` verilirse taslak düzenleme (UC-01 A1). */
export function LoadForm({ load }: Readonly<{ load?: LoadDto }>) {
  const router = useRouter();
  const initial = load ? toFormValues(load) : EMPTY;
  const [coldChain, setColdChain] = useState(initial.requiresColdChain);
  const { errors, formError, pending, onSubmit } = useApiForm<LoadDto>({
    schema: loadSchema,
    url: load ? `/api/loads/${load.id}` : "/api/loads",
    method: load ? "PATCH" : "POST",
    toBody,
    onSuccess: (saved) => {
      toast.success(saved.status === "TASLAK" ? "Taslak kaydedildi." : `#${saved.listingNo} numaralı ilan yayınlandı.`);
      router.push(`/loads/${saved.id}`);
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="originCity" label="Çıkış ili" errors={errors.originCity}>
          <CitySelect id="originCity" name="originCity" defaultValue={initial.originCity} />
        </Field>
        <Field id="destinationCity" label="Varış ili" errors={errors.destinationCity}>
          <CitySelect id="destinationCity" name="destinationCity" defaultValue={initial.destinationCity} />
        </Field>
        <Field id="cargoType" label="Yük türü" errors={errors.cargoType}>
          <EnumSelect id="cargoType" name="cargoType" labels={CARGO_TYPE_LABELS} defaultValue={initial.cargoType} />
        </Field>
        <Field id="weightTons" label="Ağırlık (ton)" errors={errors.weightTons} hint="1–40 ton">
          <Input id="weightTons" name="weightTons" type="number" step={0.1} inputMode="decimal" defaultValue={initial.weightTons} />
        </Field>
        <Field id="loadingAt" label="Yükleme tarihi ve saati" errors={errors.loadingAt}>
          <Input id="loadingAt" name="loadingAt" type="datetime-local" defaultValue={initial.loadingAt} />
        </Field>
        <Field id="requiredBodyType" label="Zorunlu kasa tipi" errors={errors.requiredBodyType}>
          <EnumSelect
            id="requiredBodyType"
            name="requiredBodyType"
            labels={BODY_TYPE_LABELS}
            placeholder="Fark etmez"
            defaultValue={initial.requiredBodyType}
          />
        </Field>
      </div>
      <fieldset className="grid gap-3 rounded-xl border p-3">
        <legend className="px-1 text-sm font-medium">Özel şartlar</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="requiresColdChain" checked={coldChain} onChange={(e) => setColdChain(e.target.checked)} /> Soğuk zincir gerekli
        </label>
        {coldChain && (
          <Field id="requiredTempC" label="İstenen sıcaklık (°C)" errors={errors.requiredTempC} hint={`${MIN_TEMP} ile +${MAX_TEMP} °C arası`}>
            <Input id="requiredTempC" name="requiredTempC" type="number" step={1} defaultValue={initial.requiredTempC} className="max-w-40" />
          </Field>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="requiresAdr" defaultChecked={initial.requiresAdr} /> ADR (tehlikeli madde) uygunluğu gerekli
        </label>
        {errors.requiresAdr && <p className="text-xs text-destructive">{errors.requiresAdr[0]}</p>}
      </fieldset>
      <Field id="notes" label="Açıklama (isteğe bağlı)" errors={errors.notes}>
        <Textarea id="notes" name="notes" rows={3} defaultValue={initial.notes} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="intent" value="publish" size="lg" disabled={pending}>
          İlanı yayınla
        </Button>
        <Button type="submit" name="intent" value="draft" size="lg" variant="outline" disabled={pending}>
          Taslak olarak kaydet
        </Button>
      </div>
    </form>
  );
}
