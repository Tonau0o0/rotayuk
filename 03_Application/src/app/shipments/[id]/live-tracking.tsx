"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LazyMap } from "@/components/lazy-map";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { LatLng } from "@/lib/domain/types";
import { formatTime } from "@/lib/format";
import { LOCATION_INTERVAL_MS } from "@/lib/location-interval";
import type { LocationDto } from "@/server/dto";

interface Props {
  shipmentId: string;
  origin: LatLng;
  destination: LatLng;
}

/** Yük sahibinin takip ekranı: 30 sn'de bir sorgular, erişim kapanınca durur (NFR-04). */
export function LiveTracking({ shipmentId, origin, destination }: Readonly<Props>) {
  const router = useRouter();
  const [location, setLocation] = useState<LocationDto | null>(null);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    if (stopped) return;
    let active = true;
    async function poll() {
      try {
        const result = await apiFetch<{ location: LocationDto | null }>(`/api/shipments/${shipmentId}/location`, { method: "GET" });
        if (active) setLocation(result.location);
      } catch (error) {
        const closed = error instanceof ApiClientError && (error.status === 401 || error.status === 403);
        if (!active || !closed) return; // geçici hatada sonraki turda yeniden denenir
        setLocation(null);
        setStopped(true);
        router.refresh();
      }
    }
    void poll();
    const timer = setInterval(poll, LOCATION_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [shipmentId, stopped, router]);

  const { focus, markers } = useMemo(
    () => ({
      focus: [origin, destination],
      markers: [
        { id: "origin", ...origin, symbol: "🟢", label: "Çıkış" },
        { id: "destination", ...destination, symbol: "🏁", label: "Varış" },
      ],
    }),
    [origin, destination],
  );

  if (stopped) return <p className="text-sm">Canlı konum paylaşımı sona erdi.</p>;
  return (
    <div className="space-y-2">
      <LazyMap focus={focus} markers={markers} vehicle={location} />
      <p className="text-sm text-muted-foreground" data-testid="last-location">
        {location
          ? `Son konum: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} · ${formatTime(location.recordedAt)}`
          : "Sürücünün ilk konumu bekleniyor…"}
      </p>
    </div>
  );
}
