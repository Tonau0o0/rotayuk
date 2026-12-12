import { cityLocation } from "@/lib/constants/cities";
import { radarsOnRoute } from "@/lib/domain/radar";
import { planBreaks } from "@/lib/domain/route-planner";
import type { LatLng } from "@/lib/domain/types";
import { prisma } from "@/lib/db";
import { decimate } from "@/lib/geo/geo";
import type { RouteInput } from "@/lib/validation/schemas";
import { resolveRadars } from "../providers/radar";
import { resolveRoute } from "../providers/routing";

const MAX_CLIENT_POINTS = 1500;

const toPoint = (place: RouteInput["origin"]): LatLng => (typeof place === "string" ? cityLocation(place) : place);

/** FR-07 + FR-08. Harici servisler paralel çağrılır; ikisi de kesilse bile toplam bekleme ≤ 5 sn'dir. */
export async function planRoute(input: RouteInput) {
  const [route, radar, restStops] = await Promise.all([
    resolveRoute(toPoint(input.origin), toPoint(input.destination)),
    resolveRadars(),
    prisma.restStop.findMany({ select: { id: true, name: true, lat: true, lng: true } }),
  ]);
  const plan = planBreaks(route, input.breakIntervalH, restStops);
  return {
    source: route.source,
    routeNotice: route.notice,
    distanceKm: route.distanceKm,
    drivingMinutes: route.drivingMinutes,
    breakMinutes: plan.breakMinutes,
    totalMinutes: plan.totalMinutes,
    breakIntervalH: input.breakIntervalH,
    breaks: plan.breaks,
    path: decimate(route.path, MAX_CLIENT_POINTS),
    radars: radarsOnRoute(route.path, radar.radars),
    radarSource: radar.source,
    radarNotice: radar.notice,
  };
}
export type RoutePlan = Awaited<ReturnType<typeof planRoute>>;
