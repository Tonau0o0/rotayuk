"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CitySelect } from "@/components/city-select";
import { Field, FormError, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatTons, localInputToIso } from "@/lib/format";
import { BODY_TYPE_LABELS } from "@/lib/labels";
import { vehicleListingSchema } from "@/lib/validation/schemas";
import type { VehicleDto, VehicleListingDto } from "@/server/dto";

/** FR-04: kasa tipi, tonaj ve soğutma bilgisi seçilen araçtan gelir. */
export function VehicleListingForm({ vehicles }: Readonly<{ vehicles: VehicleDto[] }>) {
  const router = useRouter();
  const { errors, formError, pending, onSubmit } = useApiForm<VehicleListingDto>({
    schema: vehicleListingSchema,
    url: "/api/vehicle-listings",
    toBody: (form) => ({
      ...Object.fromEntries(form),
      availableFrom: localInputToIso(String(form.get("availableFrom"))),
      availableTo: localInputToIso(String(form.get("availableTo"))),
    }),
    onSuccess: (listing) => {
      toast.success(`#${listing.listingNo} numaralı boş araç ilanı yayınlandı.`);
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="vehicleId" label="Araç" errors={errors.vehicleId}>
          <NativeSelect id="vehicleId" name="vehicleId" className="w-full">
            {vehicles.map((v) => (
              <NativeSelectOption key={v.id} value={v.id}>
                {v.plate} · {BODY_TYPE_LABELS[v.bodyType]} · {formatTons(v.maxTonnage)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="hidden sm:block" />
        <Field id="originCity" label="Çıkış ili" errors={errors.originCity}>
          <CitySelect id="originCity" name="originCity" />
        </Field>
        <Field id="destinationCity" label="Varış ili" errors={errors.destinationCity}>
          <CitySelect id="destinationCity" name="destinationCity" />
        </Field>
        <Field id="availableFrom" label="Müsaitlik başlangıcı" errors={errors.availableFrom}>
          <Input id="availableFrom" name="availableFrom" type="datetime-local" />
        </Field>
        <Field id="availableTo" label="Müsaitlik bitişi" errors={errors.availableTo}>
          <Input id="availableTo" name="availableTo" type="datetime-local" />
        </Field>
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        İlanı yayınla
      </Button>
    </form>
  );
}
