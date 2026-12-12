"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EnumSelect } from "@/components/enum-select";
import { Field, FormError, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BodyType } from "@/lib/domain/types";
import { BODY_TYPE_LABELS } from "@/lib/labels";
import { vehicleSchema } from "@/lib/validation/schemas";
import type { VehicleDto } from "@/server/dto";

interface CoolingFieldsProps {
  vehicle?: VehicleDto;
  errors: Record<string, string[]>;
}

/** Soğutma aralığı yalnız frigorifik araçta sorulur. */
function CoolingFields({ vehicle, errors }: Readonly<CoolingFieldsProps>) {
  return (
    <>
      <Field id="coolingMinC" label="En düşük sıcaklık (°C)" errors={errors.coolingMinC} hint="−25 ile +15 °C arası">
        <Input id="coolingMinC" name="coolingMinC" type="number" defaultValue={vehicle?.coolingMinC ?? ""} />
      </Field>
      <Field id="coolingMaxC" label="En yüksek sıcaklık (°C)" errors={errors.coolingMaxC}>
        <Input id="coolingMaxC" name="coolingMaxC" type="number" defaultValue={vehicle?.coolingMaxC ?? ""} />
      </Field>
    </>
  );
}

/** FR-02: araç ekleme; `vehicle` verilirse düzenleme. */
export function VehicleForm({ vehicle }: Readonly<{ vehicle?: VehicleDto }>) {
  const router = useRouter();
  const [bodyType, setBodyType] = useState<BodyType>(vehicle?.bodyType ?? "TENTELI");
  const { errors, formError, pending, onSubmit } = useApiForm<VehicleDto>({
    schema: vehicleSchema,
    url: vehicle ? `/api/vehicles/${vehicle.id}` : "/api/vehicles",
    method: vehicle ? "PATCH" : "POST",
    toBody: (form) => Object.fromEntries(form),
    onSuccess: (saved) => {
      toast.success(`${saved.plate} kaydedildi. Belgeler yönetici doğrulaması bekliyor.`);
      router.push("/carrier/vehicles");
      router.refresh();
    },
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="plate" label="Plaka" errors={errors.plate}>
          <Input id="plate" name="plate" placeholder="32 ABC 123" defaultValue={vehicle?.plate} />
        </Field>
        <Field id="bodyType" label="Kasa tipi" errors={errors.bodyType}>
          <EnumSelect id="bodyType" name="bodyType" labels={BODY_TYPE_LABELS} value={bodyType} onChange={(e) => setBodyType(e.target.value as BodyType)} />
        </Field>
        <Field id="maxTonnage" label="Azami tonaj (ton)" errors={errors.maxTonnage} hint="1–40 ton">
          <Input id="maxTonnage" name="maxTonnage" type="number" step={0.1} inputMode="decimal" defaultValue={vehicle?.maxTonnage} />
        </Field>
        <Field id="documentNo" label="SRC / K1 belge no" errors={errors.documentNo}>
          <Input id="documentNo" name="documentNo" defaultValue={vehicle?.documentNo} />
        </Field>
        {bodyType === "FRIGORIFIK" && <CoolingFields vehicle={vehicle} errors={errors} />}
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {vehicle ? "Değişiklikleri kaydet" : "Aracı kaydet"}
      </Button>
    </form>
  );
}
