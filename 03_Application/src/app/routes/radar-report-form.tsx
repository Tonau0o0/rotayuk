"use client";

import { toast } from "sonner";
import { EnumSelect } from "@/components/enum-select";
import { Field, FormError, numberOrUndefined, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LatLng } from "@/lib/domain/types";
import { RADAR_TYPE_LABELS } from "@/lib/labels";
import { radarReportSchema } from "@/lib/validation/schemas";

/** Topluluk bildirimi: yönetici doğrulayana kadar rotalarda gösterilmez. Koordinat boşsa aracın son konumu kullanılır. */
export function RadarReportForm({ position }: Readonly<{ position: LatLng | null }>) {
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: radarReportSchema,
    url: "/api/radar-reports",
    toBody: (form) => ({
      type: form.get("type"),
      lat: numberOrUndefined(form.get("lat")) ?? position?.lat,
      lng: numberOrUndefined(form.get("lng")) ?? position?.lng,
      description: form.get("description"),
    }),
    onSuccess: () => {
      toast.success("Bildiriminiz yönetici onayına gönderildi.");
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3 sm:grid-cols-4">
      <div className="sm:col-span-4">
        <FormError message={formError} />
      </div>
      <Field id="type" label="Tür" errors={errors.type}>
        <EnumSelect id="type" name="type" labels={RADAR_TYPE_LABELS} />
      </Field>
      <Field id="lat" label="Enlem" errors={errors.lat} hint="Boşsa aracın son konumu">
        <Input id="lat" name="lat" type="number" step="any" placeholder={position?.lat.toFixed(5)} />
      </Field>
      <Field id="lng" label="Boylam" errors={errors.lng}>
        <Input id="lng" name="lng" type="number" step="any" placeholder={position?.lng.toFixed(5)} />
      </Field>
      <Field id="description" label="Açıklama" errors={errors.description}>
        <Input id="description" name="description" />
      </Field>
      <Button type="submit" variant="outline" className="w-fit" disabled={pending}>
        Bildir
      </Button>
    </form>
  );
}
