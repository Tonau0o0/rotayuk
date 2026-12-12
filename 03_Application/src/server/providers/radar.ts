import { z } from "zod";
import { FALLBACK_RADAR_WARNING, type RadarMarker } from "@/lib/domain/radar";
import { RADAR_TYPES } from "@/lib/domain/types";
import { prisma } from "@/lib/db";
import { fetchExternalJson } from "./external-fetch";

export interface RadarProvider {
  list(): Promise<RadarMarker[]>;
}

const externalSchema = z.object({
  points: z.array(
    z.object({
      id: z.string(),
      type: z.enum(RADAR_TYPES),
      lat: z.number(),
      lng: z.number(),
      speedLimit: z.number().nullable().default(null),
      description: z.string().nullable().default(null),
    }),
  ),
});

export class ExternalRadarProvider implements RadarProvider {
  constructor(private readonly url: string | undefined) {}

  async list(): Promise<RadarMarker[]> {
    if (!this.url) throw new Error("RADAR_API_URL tanımlı değil");
    return externalSchema.parse(await fetchExternalJson(this.url)).points;
  }
}

/** Yalnız yönetici tarafından doğrulanmış topluluk noktaları. */
export class CommunityRadarProvider implements RadarProvider {
  list(): Promise<RadarMarker[]> {
    return prisma.radarPoint.findMany({
      where: { status: "VERIFIED" },
      select: { id: true, type: true, lat: true, lng: true, speedLimit: true, description: true },
    });
  }
}

export interface ResolvedRadars {
  radars: RadarMarker[];
  source: "EXTERNAL" | "COMMUNITY";
  notice: string | null;
}

export async function resolveRadars(
  primary: RadarProvider = new ExternalRadarProvider(process.env.RADAR_API_URL),
  fallback: RadarProvider = new CommunityRadarProvider(),
): Promise<ResolvedRadars> {
  try {
    return { radars: await primary.list(), source: "EXTERNAL", notice: null };
  } catch (error) {
    console.warn("[radar] Harici servis kullanılamadı:", error instanceof Error ? error.message : error);
    return { radars: await fallback.list(), source: "COMMUNITY", notice: FALLBACK_RADAR_WARNING };
  }
}
