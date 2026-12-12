"use client";

import { StarIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function RejectBookingDialog({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    try {
      await apiFetch(`/api/bookings/${bookingId}/reject`, { method: "POST", body: { reason } });
      toast.success("Talep reddedildi.");
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Reddet
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Talebi reddet</DialogTitle>
          <DialogDescription>Yük sahibine iletilecek kısa bir neden yazabilirsiniz (opsiyonel).</DialogDescription>
        </DialogHeader>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Vazgeç
          </Button>
          <Button variant="destructive" onClick={submit} disabled={pending}>
            Reddet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Yük sahibinin taşıyıcıyı puanlaması (tek yönlü; taşıyıcı yük sahibini puanlamaz). */
export function ReviewDialog({
  bookingId,
  carrierName,
}: {
  bookingId: string;
  /** Puanlanan taşıyıcının adı (asla görüntüleyen kullanıcı değil). */
  carrierName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    try {
      await apiFetch("/api/reviews", { method: "POST", body: { bookingId, rating, comment } });
      toast.success("Değerlendirmeniz kaydedildi.");
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <StarIcon /> Taşıyıcıyı puanla
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Taşıyıcı: {carrierName}</DialogTitle>
          <DialogDescription>
            Bu seferi yapan taşıyıcıyı puanlıyorsunuz. Puanınız ve yorumunuz {carrierName} adlı taşıyıcının herkese
            açık profilinde görünür.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-1" role="radiogroup" aria-label="Puan">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} yıldız`}
              onClick={() => setRating(n)}
              className="rounded p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <StarIcon className={cn("size-7", n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
            </button>
          ))}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`comment-${bookingId}`}>Yorum (opsiyonel)</Label>
          <Textarea
            id={`comment-${bookingId}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={3}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Vazgeç
          </Button>
          <Button onClick={submit} disabled={pending}>
            Gönder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
