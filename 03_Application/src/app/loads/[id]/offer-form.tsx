"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Field, FormError, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatTons } from "@/lib/format";
import { BODY_TYPE_LABELS } from "@/lib/labels";
import { offerSchema } from "@/lib/validation/schemas";
import type { VehicleDto } from "@/server/dto";

export function OfferForm({ loadId, vehicles }: Readonly<{ loadId: string; vehicles: VehicleDto[] }>) {
  const router = useRouter();
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: offerSchema,
    url: "/api/offers",
    toBody: (form) => ({ direction: "CARRIER_OFFER", loadId, vehicleId: form.get("vehicleId") }),
    onSuccess: () => {
      toast.success("Teklifiniz yük sahibine iletildi.");
      router.refresh();
    },
  });
  if (vehicles.length === 0) {
    return (
      <p className="text-sm">
        Teklif için önce <Link href="/carrier/vehicles" className="underline">araç ekleyin</Link>.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <FormError message={formError} />
      <Field id="vehicleId" label="Araç" errors={errors.vehicleId}>
        <NativeSelect id="vehicleId" name="vehicleId" className="w-full">
          {vehicles.map((v) => (
            <NativeSelectOption key={v.id} value={v.id}>
              {v.plate} · {BODY_TYPE_LABELS[v.bodyType]} · {formatTons(v.maxTonnage)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>Teklif gönder</Button>
    </form>
  );
}
