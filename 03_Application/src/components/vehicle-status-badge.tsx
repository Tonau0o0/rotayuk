import { Badge } from "@/components/ui/badge";
import { formatUntil } from "@/lib/format";
import { BLOCK_REASON_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { VehicleStatusDto } from "@/server/dto";

/** "Müsait" · "Seferde · 16 Ara 18:00'e kadar" · "Kullanım dışı · 20 Ara'ya kadar (Kiralandı)" */
export function vehicleStatusText(status: VehicleStatusDto): string {
  switch (status.kind) {
    case "AVAILABLE":
      return "Müsait";
    case "ON_TRIP":
      return `Seferde · ${formatUntil(status.until, { withTime: true })} kadar`;
    case "UNAVAILABLE":
      return `Kullanım dışı · ${formatUntil(status.until)} kadar (${BLOCK_REASON_LABELS[status.reason]})`;
  }
}

const COLORS: Record<VehicleStatusDto["kind"], string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  ON_TRIP: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100",
  UNAVAILABLE: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function VehicleStatusBadge({ status, className }: { status: VehicleStatusDto; className?: string }) {
  return (
    <Badge className={cn("h-auto border-0 whitespace-normal", COLORS[status.kind], className)}>
      {vehicleStatusText(status)}
    </Badge>
  );
}
