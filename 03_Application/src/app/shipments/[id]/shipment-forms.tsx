"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ApiActionButton } from "@/components/api-action-button";
import { EnumSelect } from "@/components/enum-select";
import { Field, FormError, numberOrUndefined, useApiForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DELAY_REASON_LABELS } from "@/lib/labels";
import { cancelSchema, delaySchema, deliverSchema, reviewSchema } from "@/lib/validation/schemas";

interface ShipmentProps {
  shipmentId: string;
}

function useRefreshWith(message: string) {
  const router = useRouter();
  return () => {
    toast.success(message);
    router.refresh();
  };
}

export function StartButton({ shipmentId }: Readonly<ShipmentProps>) {
  return (
    <ApiActionButton
      size="lg"
      url={`/api/shipments/${shipmentId}/start`}
      confirmText="Yük teslim alındı, yola çıkılsın mı?"
      successText="Sevkiyat yolda."
    >
      Yola çık
    </ApiActionButton>
  );
}

/** FR-10 */
export function DeliverForm({ shipmentId }: Readonly<ShipmentProps>) {
  const onSuccess = useRefreshWith("Teslimat onaylandı.");
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: deliverSchema,
    url: `/api/shipments/${shipmentId}/deliver`,
    toBody: (form) => ({ code: form.get("code") }),
    onSuccess,
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3">
      <FormError message={formError} />
      <Field id="code" label="6 haneli teslim kodu" errors={errors.code}>
        <Input id="code" name="code" inputMode="numeric" maxLength={6} autoComplete="off" className="max-w-40 font-mono tracking-widest" />
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        Teslim et
      </Button>
    </form>
  );
}

/** FR-12 */
export function DelayForm({ shipmentId }: Readonly<ShipmentProps>) {
  const onSuccess = useRefreshWith("Gecikme yük sahibine bildirildi.");
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: delaySchema,
    url: `/api/shipments/${shipmentId}/delays`,
    toBody: (form) => ({ reason: form.get("reason"), minutes: numberOrUndefined(form.get("minutes")) }),
    onSuccess,
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <FormError message={formError} />
      </div>
      <Field id="reason" label="Neden" errors={errors.reason}>
        <EnumSelect id="reason" name="reason" labels={DELAY_REASON_LABELS} />
      </Field>
      <Field id="minutes" label="Tahmini gecikme (dk)" errors={errors.minutes} hint="15–1440 dk">
        <Input id="minutes" name="minutes" type="number" />
      </Field>
      <Button type="submit" variant="outline" className="w-fit" disabled={pending}>
        Gecikmeyi bildir
      </Button>
    </form>
  );
}

const RATING_LABELS = { 5: "5 – Çok iyi", 4: "4 – İyi", 3: "3 – Orta", 2: "2 – Kötü", 1: "1 – Çok kötü" };

/** FR-11: erken ve mükerrer puanlama sunucuda gerekçesiyle reddedilir (AC-08-2). */
export function ReviewForm({ shipmentId, targetName }: ShipmentProps & { targetName: string }) {
  const onSuccess = useRefreshWith("Değerlendirmeniz kaydedildi.");
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: reviewSchema,
    url: `/api/shipments/${shipmentId}/reviews`,
    toBody: (form) => ({ rating: numberOrUndefined(form.get("rating")), comment: form.get("comment") }),
    onSuccess,
  });
  return (
    <form onSubmit={onSubmit} noValidate className="mt-3 grid gap-3">
      <FormError message={formError} />
      <Field id="rating" label={`${targetName} için puanınız`} errors={errors.rating}>
        <EnumSelect id="rating" name="rating" labels={RATING_LABELS} placeholder="Puan seçin" defaultValue="" />
      </Field>
      <Field id="comment" label="Yorum (isteğe bağlı)" errors={errors.comment} hint="En fazla 500 karakter">
        <Textarea id="comment" name="comment" rows={2} />
      </Field>
      <Button type="submit" variant="outline" className="w-fit" disabled={pending}>
        Puanla
      </Button>
    </form>
  );
}

/** BR-04 */
export function CancelForm({ shipmentId }: Readonly<ShipmentProps>) {
  const onSuccess = useRefreshWith("Sevkiyat iptal edildi.");
  const { errors, formError, pending, onSubmit } = useApiForm({
    schema: cancelSchema,
    url: `/api/shipments/${shipmentId}/cancel`,
    toBody: (form) => ({ reason: form.get("reason") }),
    onSuccess,
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3">
      <FormError message={formError} />
      <p className="text-sm text-muted-foreground">Taraflar yüklemeye en az 2 saat kala iptal edebilir.</p>
      <Field id="cancelReason" label="Gerekçe (isteğe bağlı)" errors={errors.reason}>
        <Input id="cancelReason" name="reason" />
      </Field>
      <Button type="submit" variant="destructive" className="w-fit" disabled={pending}>
        İptal et
      </Button>
    </form>
  );
}
