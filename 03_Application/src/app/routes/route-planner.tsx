"use client";

import { useState } from "react";
import { CitySelect } from "@/components/city-select";
import { Field, FormError, numberOrUndefined, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { routeSchema } from "@/lib/validation/schemas";
import type { RoutePlan } from "@/server/services/route-service";
import { RouteResult } from "./route-result";

/** FR-07 formu */
export function RoutePlanner() {
  const [result, setResult] = useState<{ id: number; plan: RoutePlan } | null>(null);
  const { errors, formError, pending, onSubmit } = useApiForm<RoutePlan>({
    schema: routeSchema,
    url: "/api/routes",
    toBody: (form) => ({
      origin: form.get("origin"),
      destination: form.get("destination"),
      breakIntervalH: numberOrUndefined(form.get("breakIntervalH")),
    }),
    onSuccess: (plan) => setResult((previous) => ({ id: (previous?.id ?? 0) + 1, plan })),
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <FormError message={formError} />
            </div>
            <Field id="origin" label="Başlangıç" errors={errors.origin}>
              <CitySelect id="origin" name="origin" />
            </Field>
            <Field id="destination" label="Varış" errors={errors.destination}>
              <CitySelect id="destination" name="destination" />
            </Field>
            <Field id="breakIntervalH" label="Mola aralığı (saat)" errors={errors.breakIntervalH} hint="1,0–4,5 saat">
              <Input id="breakIntervalH" name="breakIntervalH" type="number" step={0.1} defaultValue={4} />
            </Field>
            <Button type="submit" className="w-fit" disabled={pending}>
              {pending ? "Hesaplanıyor…" : "Rota oluştur"}
            </Button>
          </form>
        </CardContent>
      </Card>
      {result && <RouteResult key={result.id} plan={result.plan} />}
    </div>
  );
}
