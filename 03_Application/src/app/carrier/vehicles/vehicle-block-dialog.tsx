"use client";

import { BanIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { VEHICLE_BLOCK_REASONS } from "@/lib/domain/types";
import { BLOCK_REASON_LABELS } from "@/lib/labels";

/** datetime-local value (browser local time) → ISO string. */
const toIso = (value: FormDataEntryValue | null) => (value ? new Date(String(value)).toISOString() : undefined);

/** Current browser-local time as a datetime-local value. */
function localNow(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

interface BlockResult {
  affectedListingIds: string[];
  rejectedBookingCount: number;
}

/** "Kullanım dışı işaretle": start, end, reason (+ note). */
export function VehicleBlockDialog({ vehicleId, plate }: { vehicleId: string; plate: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [defaultStart, setDefaultStart] = useState("");

  function onOpenChange(next: boolean) {
    if (next) {
      setDefaultStart(localNow());
      setError(null);
    }
    setOpen(next);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await apiFetch<BlockResult>(`/api/vehicles/${vehicleId}/blocks`, {
        method: "POST",
        body: {
          startAt: toIso(form.get("startAt")),
          endAt: toIso(form.get("endAt")),
          reason: form.get("reason"),
          note: form.get("note"),
        },
      });
      const parts = ["Araç kullanım dışı olarak işaretlendi."];
      if (result.affectedListingIds.length > 0) {
        parts.push(`${result.affectedListingIds.length} ilan "Kullanılamıyor" durumuna alındı.`);
      }
      if (result.rejectedBookingCount > 0) parts.push(`${result.rejectedBookingCount} bekleyen talep reddedildi.`);
      toast.success(parts.join(" "));
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <BanIcon /> Kullanım dışı işaretle
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Kullanım dışı işaretle · {plate}</DialogTitle>
            <DialogDescription>
              Bu aralıkla çakışan ve onaylı yükü olmayan ilanlarınız &quot;Kullanılamıyor&quot; olur, bekleyen talepleri
              reddedilir. Onaylı yükü olan bir ilanla çakışan kayıt oluşturulamaz.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor={`startAt-${vehicleId}`}>Başlangıç</Label>
              <Input
                id={`startAt-${vehicleId}`}
                name="startAt"
                type="datetime-local"
                defaultValue={defaultStart}
                key={defaultStart}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`endAt-${vehicleId}`}>Bitiş</Label>
              <Input id={`endAt-${vehicleId}`} name="endAt" type="datetime-local" min={defaultStart} required />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`reason-${vehicleId}`}>Sebep</Label>
            <NativeSelect id={`reason-${vehicleId}`} name="reason" defaultValue="RENTED" className="w-full" required>
              {VEHICLE_BLOCK_REASONS.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {BLOCK_REASON_LABELS[r]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`note-${vehicleId}`}>Not (opsiyonel)</Label>
            <Textarea id={`note-${vehicleId}`} name="note" maxLength={300} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
