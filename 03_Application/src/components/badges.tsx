import { StarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ShipmentStatus, VerificationStatus } from "@/lib/domain/types";
import { formatNumber } from "@/lib/format";
import { SHIPMENT_STATUS_LABELS, VERIFICATION_LABELS } from "@/lib/labels";

const STATUS_COLORS: Record<ShipmentStatus, string> = {
  TASLAK: "bg-zinc-200 text-zinc-700",
  ILAN_ACIK: "bg-emerald-100 text-emerald-900",
  TEKLIF_BEKLIYOR: "bg-amber-100 text-amber-900",
  ESLESTI: "bg-blue-100 text-blue-900",
  YOLDA: "bg-violet-100 text-violet-900",
  TESLIM_EDILDI: "bg-teal-100 text-teal-900",
  TAMAMLANDI: "bg-sky-100 text-sky-900",
  IPTAL_EDILDI: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: Readonly<{ status: ShipmentStatus }>) {
  return (
    <Badge data-testid="status" className={STATUS_COLORS[status]}>
      {SHIPMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

const VERIFICATION_COLORS: Record<VerificationStatus, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  VERIFIED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-red-100 text-red-900",
};

/** A-08: doğrulanmamış araç kaydedilip ilan edilebilir ama teklif ve eşleşmede kullanılamaz (CR-02). */
export function VerificationBadge({ status }: Readonly<{ status: VerificationStatus }>) {
  return <Badge className={VERIFICATION_COLORS[status]}>{VERIFICATION_LABELS[status]}</Badge>;
}

export function Rating({ average, count }: Readonly<{ average: number; count: number }>) {
  if (count === 0) return <span className="text-xs text-muted-foreground">Henüz puan yok</span>;
  return (
    <span className="inline-flex items-center gap-1 text-xs" aria-label={`Ortalama puan ${formatNumber(average)}`}>
      <StarIcon className="size-3.5 fill-amber-400 text-amber-400" />
      {formatNumber(average)} <span className="text-muted-foreground">({count})</span>
    </span>
  );
}
