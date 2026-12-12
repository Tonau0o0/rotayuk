"use client";

import { useEffect, useState } from "react";
import { nearbyAlerts, type RadarMarker } from "@/lib/domain/radar";
import type { LatLng } from "@/lib/domain/types";
import { pointAlong } from "@/lib/geo/geo";
import type { RoutePlan } from "@/server/services/route-service";

const TICK_MS = 150;
/** 2 km'lik uyarı çemberini atlamamak için adım, çemberden geçen en kısa kirişten (3,4 km) küçüktür. */
const STEP_KM = 1.5;

interface DriveState {
  position: LatLng | null;
  alerts: { radar: RadarMarker; distanceKm: number }[];
}

/** Aynı nokta için tek uyarı tutulur; en yeni uyarı en üsttedir. */
function moveTo(state: DriveState, position: LatLng, radars: readonly RadarMarker[]): DriveState {
  const known = new Set(state.alerts.map((a) => a.radar.id));
  const fresh = nearbyAlerts(position, radars).filter((a) => !known.has(a.radar.id));
  return { position, alerts: fresh.length > 0 ? [...fresh, ...state.alerts] : state.alerts };
}

/** FR-08: araç konumu (GPS veya hızlandırılmış simülasyon) ilerledikçe ≤ 2 km radar uyarıları. */
export function useDrive(plan: RoutePlan) {
  const [mode, setMode] = useState<"off" | "gps" | "simulation">("off");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<DriveState>({ position: null, alerts: [] });

  useEffect(() => {
    if (mode !== "simulation") return;
    let travelledKm = 0;
    const timer = setInterval(() => {
      const fraction = Math.min(1, travelledKm / plan.distanceKm);
      setState((s) => moveTo(s, pointAlong(plan.path, fraction), plan.radars));
      travelledKm += STEP_KM;
      if (fraction === 1) setMode("off");
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [mode, plan]);

  useEffect(() => {
    if (mode !== "gps") return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => setState((s) => moveTo(s, { lat: coords.latitude, lng: coords.longitude }, plan.radars)),
      () => {
        setError("Cihaz konumu alınamadı.");
        setMode("off");
      },
      { enableHighAccuracy: true },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [mode, plan]);

  const toggle = (next: "gps" | "simulation") => () => {
    setError(null);
    if (mode !== next) setState({ position: null, alerts: [] });
    setMode(mode === next ? "off" : next);
  };
  return { ...state, mode, error, toggleSimulation: toggle("simulation"), toggleGps: toggle("gps") };
}
