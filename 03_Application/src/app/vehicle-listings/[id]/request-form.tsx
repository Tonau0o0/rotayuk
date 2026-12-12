"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Field, FormError, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatTons } from "@/lib/format";
import { offerSchema } from "@/lib/validation/schemas";
import type { LoadDto } from "@/server/dto";

/** UC-02 A1: yük sahibi, açık yük ilanlarından biriyle boş araca talep gönderir. */
export function RequestForm({ vehicleListingId, loads }: Readonly<{ vehicleListingId: string; loads: LoadDto[] }>) {
  const router = useRouter();
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: offerSchema,
    url: "/api/offers",
    toBody: (form) => ({ direction: "SHIPPER_REQUEST", vehicleListingId, loadId: form.get("loadId") }),
    onSuccess: () => {
      toast.success("Talebiniz taşıyıcıya iletildi.");
      router.push("/offers");
    },
  });
  if (loads.length === 0) {
    return (
      <p className="text-sm">
        Talep için önce <Link href="/loads/new" className="underline">yük ilanı açın</Link>.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <FormError message={formError} />
      <Field id="loadId" label="Yük ilanınız" errors={errors.loadId}>
        <NativeSelect id="loadId" name="loadId" className="w-full">
          {loads.map((l) => (
            <NativeSelectOption key={l.id} value={l.id}>
              #{l.listingNo} · {l.originCity} → {l.destinationCity} · {formatTons(l.weightTons)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        Talep gönder
      </Button>
    </form>
  );
}
