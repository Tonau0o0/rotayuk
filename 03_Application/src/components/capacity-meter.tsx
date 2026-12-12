import { formatVolume, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";

function Bar({ label, remaining, total, format }: {
  label: string;
  remaining: number;
  total: number;
  format: (n: number) => string;
}) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">
          {format(remaining)} <span className="text-muted-foreground">/ {format(total)}</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
        <div
          className={cn("h-full rounded-full", pct < 15 ? "bg-orange-500" : "bg-emerald-500")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Remaining vs. originally announced empty capacity (both dimensions). */
export function CapacityMeter(props: {
  remainingVolumeM3: number;
  emptyVolumeM3: number;
  remainingWeightKg: number;
  emptyWeightKg: number;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2", props.className)}>
      <Bar label="Boş hacim" remaining={props.remainingVolumeM3} total={props.emptyVolumeM3} format={formatVolume} />
      <Bar label="Boş ağırlık" remaining={props.remainingWeightKg} total={props.emptyWeightKg} format={formatWeight} />
    </div>
  );
}
