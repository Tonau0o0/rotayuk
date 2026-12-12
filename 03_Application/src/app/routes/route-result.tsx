"use client";

import { useMemo } from "react";
import { LazyMap } from "@/components/lazy-map";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RadarMarker } from "@/lib/domain/radar";
import { formatKm, formatMinutes } from "@/lib/format";
import { RADAR_TYPE_LABELS } from "@/lib/labels";
import type { RoutePlan } from "@/server/services/route-service";
import { RadarReportForm } from "./radar-report-form";
import { useDrive } from "./use-drive";

const radarLabel = (r: RadarMarker) =>
  [RADAR_TYPE_LABELS[r.type], r.description, r.speedLimit && `${r.speedLimit} km/sa`].filter(Boolean).join(" · ");

function buildMarkers(plan: RoutePlan) {
  const stops = plan.breaks.flatMap(({ index, stop }) =>
    stop ? [{ id: `break-${index}`, lat: stop.lat, lng: stop.lng, symbol: "☕", label: `${index}. mola: ${stop.name}` }] : [],
  );
  return [
    { id: "start", ...plan.path[0], symbol: "🟢", label: "Başlangıç" },
    { id: "end", ...plan.path[plan.path.length - 1], symbol: "🏁", label: "Varış" },
    ...stops,
    ...plan.radars.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, symbol: r.type === "CHECKPOINT" ? "👮" : "📸", label: radarLabel(r) })),
  ];
}

function Stat({ label, value, testId }: Readonly<{ label: string; value: string; testId: string }>) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold" data-testid={testId}>
        {value}
      </p>
    </div>
  );
}

function BreakList({ breaks }: Readonly<{ breaks: RoutePlan["breaks"] }>) {
  if (breaks.length === 0) return <p className="text-sm">Bu güzergâhta mola gerekmiyor.</p>;
  return (
    <ol className="space-y-2 text-sm" data-testid="breaks">
      {breaks.map((b) => (
        <li key={b.index}>
          <b>{b.index}. mola</b> · {formatMinutes(b.atDrivingMinutes)} sürüşten sonra · {b.stop?.name ?? "–"}
          {b.distanceKm !== null && ` (${formatKm(b.distanceKm)} uzakta)`} · {b.durationMinutes} dk
          {b.warning && <p className="text-amber-700">{b.warning}</p>}
        </li>
      ))}
    </ol>
  );
}

function RadarPanel({ plan, drive }: Readonly<{ plan: RoutePlan; drive: ReturnType<typeof useDrive> }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Radar ve çevirme ({plan.radars.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={drive.toggleSimulation}>
            {drive.mode === "simulation" ? "Simülasyonu durdur" : "Sürüş simülasyonu"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={drive.toggleGps}>
            {drive.mode === "gps" ? "GPS'i durdur" : "Konumumu izle"}
          </Button>
        </div>
        {drive.error && <p className="text-destructive">{drive.error}</p>}
        <ul className="space-y-1" role="alert" data-testid="radar-alerts">
          {drive.alerts.map((a) => (
            <li key={a.radar.id} className="rounded-md bg-amber-100 px-2 py-1 text-amber-900">
              ⚠️ {formatKm(a.distanceKm)} içinde: {radarLabel(a.radar)}
            </li>
          ))}
        </ul>
        <ul className="max-h-48 space-y-1 overflow-y-auto text-muted-foreground" data-testid="radars">
          {plan.radars.map((r) => (
            <li key={r.id}>{radarLabel(r)}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function RouteResult({ plan }: Readonly<{ plan: RoutePlan }>) {
  const markers = useMemo(() => buildMarkers(plan), [plan]);
  const drive = useDrive(plan);
  const notices = [plan.radarNotice, plan.routeNotice].filter((n) => n !== null);

  return (
    <div className="space-y-4" data-testid="route-result">
      {notices.map((notice) => (
        <Alert key={notice}>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ))}
      <Card>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Mesafe" value={formatKm(plan.distanceKm)} testId="distance" />
          <Stat label="Sürüş" value={formatMinutes(plan.drivingMinutes)} testId="driving" />
          <Stat label="Mola" value={formatMinutes(plan.breakMinutes)} testId="break-time" />
          <Stat label="Toplam süre" value={formatMinutes(plan.totalMinutes)} testId="total" />
        </CardContent>
      </Card>
      <LazyMap path={plan.path} markers={markers} vehicle={drive.position} focus={plan.path} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mola durakları</CardTitle>
          </CardHeader>
          <CardContent>
            <BreakList breaks={plan.breaks} />
          </CardContent>
        </Card>
        <RadarPanel plan={plan} drive={drive} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Radar / çevirme bildir</CardTitle>
        </CardHeader>
        <CardContent>
          <RadarReportForm position={drive.position} />
        </CardContent>
      </Card>
    </div>
  );
}
