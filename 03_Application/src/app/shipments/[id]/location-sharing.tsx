"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiFetch, errorMessage } from "@/lib/api-client";
import type { LatLng } from "@/lib/domain/types";
import { formatTime } from "@/lib/format";
import { pointAlong } from "@/lib/geo/geo";
import { LOCATION_INTERVAL_MS } from "@/lib/location-interval";
import type { LocationDto } from "@/server/dto";
import type { RoutePlan } from "@/server/services/route-service";

type Mode = "off" | "gps" | "simulation";
type PositionSource = () => Promise<LatLng>;

const SIMULATION_STEP = 0.02;
const OFF_MESSAGE = "Konum paylaşımı kapalı.";

const readGps: PositionSource = () =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      () => reject(new Error("Cihaz konumu alınamadı. Konum izni verin veya simülasyonu kullanın.")),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });

/** Demo/test modu: araç, planlanan güzergâh üzerinde her gönderimde %2 ilerler. */
function simulateAlong(origin: string, destination: string): PositionSource {
  let path: LatLng[] | null = null;
  let progress = 0;
  return async () => {
    path ??= (await apiFetch<RoutePlan>("/api/routes", { method: "POST", body: { origin, destination, breakIntervalH: 4.5 } })).path;
    const point = pointAlong(path, progress);
    progress = Math.min(1, progress + SIMULATION_STEP);
    return point;
  };
}

interface Props {
  shipmentId: string;
  originCity: string;
  destinationCity: string;
}

/** Sürücü ekranı: paylaşım açıkken konumu 30 sn'de bir gönderir; sevkiyat yolda değilse kendiliğinden durur. */
export function LocationSharing({ shipmentId, originCity, destinationCity }: Readonly<Props>) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("off");
  const [message, setMessage] = useState(OFF_MESSAGE);

  useEffect(() => {
    if (mode === "off") return;
    const read = mode === "gps" ? readGps : simulateAlong(originCity, destinationCity);
    let active = true;
    async function send() {
      try {
        const body = await read();
        if (!active) return;
        const saved = await apiFetch<LocationDto>(`/api/shipments/${shipmentId}/location`, { method: "POST", body });
        if (active) setMessage(`Son gönderim: ${formatTime(saved.recordedAt)} (${saved.lat.toFixed(4)}, ${saved.lng.toFixed(4)})`);
      } catch (error) {
        if (!active) return;
        setMessage(errorMessage(error));
        if (error instanceof ApiClientError && (error.status === 403 || error.status === 409)) {
          setMode("off");
          router.refresh();
        }
      }
    }
    void send();
    const timer = setInterval(send, LOCATION_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [mode, shipmentId, originCity, destinationCity, router]);

  const toggle = (next: Mode) => () => {
    setMessage(mode === next ? OFF_MESSAGE : "Konum alınıyor…");
    setMode(mode === next ? "off" : next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={mode === "gps" ? "default" : "outline"} onClick={toggle("gps")}>
          {mode === "gps" ? "GPS paylaşımını durdur" : "GPS ile paylaş"}
        </Button>
        <Button type="button" variant={mode === "simulation" ? "default" : "outline"} onClick={toggle("simulation")}>
          {mode === "simulation" ? "Simülasyonu durdur" : "Simülasyonla paylaş"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground" role="status" data-testid="sharing-status">
        {message}
      </p>
    </div>
  );
}
