import { z } from "zod";
import type { LatLng } from "@/lib/domain/types";
import { haversineKm, interpolate } from "@/lib/geo/geo";
import { fetchExternalJson } from "./external-fetch";

export interface RouteGeometry {
  path: LatLng[];
  distanceKm: number;
  drivingMinutes: number;
}

export interface RoutingProvider {
  route(origin: LatLng, destination: LatLng): Promise<RouteGeometry>;
}

const osrmSchema = z.object({
  routes: z
    .array(
      z.object({
        distance: z.number().positive(),
        duration: z.number().positive(),
        geometry: z.object({ coordinates: z.array(z.tuple([z.number(), z.number()])).min(2) }),
      }),
    )
    .min(1),
});

export class OsrmProvider implements RoutingProvider {
  constructor(private readonly baseUrl: string) {}

  async route(origin: LatLng, destination: LatLng): Promise<RouteGeometry> {
    const coordinates = [origin, destination].map((p) => `${p.lng},${p.lat}`).join(";");
    const body = await fetchExternalJson(`${this.baseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson`);
    const [route] = osrmSchema.parse(body).routes;
    return {
      path: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
      distanceKm: route.distance / 1000,
      drivingMinutes: route.duration / 60,
    };
  }
}

const ROAD_FACTOR = 1.25;
const AVERAGE_SPEED_KMH = 70;
const STEP_KM = 5;

/** Ağ gerektirmeyen yedek: düz çizgi × 1,25 yol katsayısı, 70 km/sa ortalama hız. */
export class FallbackProvider implements RoutingProvider {
  async route(origin: LatLng, destination: LatLng): Promise<RouteGeometry> {
    const directKm = haversineKm(origin, destination);
    const steps = Math.max(1, Math.ceil(directKm / STEP_KM));
    const distanceKm = directKm * ROAD_FACTOR;
    return {
      path: Array.from({ length: steps + 1 }, (_, i) => interpolate(origin, destination, i / steps)),
      distanceKm,
      drivingMinutes: (distanceKm / AVERAGE_SPEED_KMH) * 60,
    };
  }
}

export const FALLBACK_ROUTE_NOTICE = "Rota servisine ulaşılamadı; mesafe ve süre yaklaşık (düz çizgi) hesaplandı.";

export interface ResolvedRoute extends RouteGeometry {
  source: "OSRM" | "FALLBACK";
  notice: string | null;
}

export async function resolveRoute(origin: LatLng, destination: LatLng): Promise<ResolvedRoute> {
  const fallback = async (): Promise<ResolvedRoute> => ({
    ...(await new FallbackProvider().route(origin, destination)),
    source: "FALLBACK",
    notice: FALLBACK_ROUTE_NOTICE,
  });
  if (process.env.ROUTING_PROVIDER === "fallback") return fallback();
  try {
    const provider = new OsrmProvider(process.env.OSRM_BASE_URL ?? "https://router.project-osrm.org");
    return { ...(await provider.route(origin, destination)), source: "OSRM", notice: null };
  } catch (error) {
    console.warn("[route] OSRM kullanılamadı, yedek sağlayıcıya geçildi:", error instanceof Error ? error.message : error);
    return fallback();
  }
}
