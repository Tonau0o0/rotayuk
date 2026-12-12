"use client";

import "leaflet/dist/leaflet.css";
import { divIcon, latLngBounds } from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLng } from "@/lib/domain/types";

export interface MapMarker extends LatLng {
  id: string;
  symbol: string;
  label: string;
}

/** Emoji tabanlı işaretçi: harici ikon dosyası gerektirmez. */
const icon = (symbol: string) =>
  divIcon({ html: `<span style="font-size:22px;line-height:1">${symbol}</span>`, className: "", iconSize: [24, 24], iconAnchor: [12, 12] });

function FitBounds({ points }: { points: readonly LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) map.fitBounds(latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [24, 24], maxZoom: 12 });
  }, [map, points]);
  return null;
}

export interface MapViewProps {
  path?: readonly LatLng[];
  markers?: readonly MapMarker[];
  /** Hareketli araç; değişince harita yeniden ölçeklenmez. */
  vehicle?: LatLng | null;
  /** Haritanın sığdırılacağı noktalar */
  focus: readonly LatLng[];
}

export default function MapView({ path = [], markers = [], vehicle, focus }: Readonly<MapViewProps>) {
  return (
    <div data-testid="map" className="h-[420px] overflow-hidden rounded-xl border">
      <MapContainer center={[39, 35]} zoom={6} className="isolate size-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
        />
        <FitBounds points={focus} />
        {path.length > 1 && <Polyline positions={path.map((p) => [p.lat, p.lng])} pathOptions={{ color: "#2563eb", weight: 4 }} />}
        {markers.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={icon(m.symbol)} title={m.label}>
            <Popup>{m.label}</Popup>
          </Marker>
        ))}
        {vehicle && <Marker position={[vehicle.lat, vehicle.lng]} icon={icon("🚚")} title="Araç konumu" zIndexOffset={1000} />}
      </MapContainer>
    </div>
  );
}
