import { z } from "zod";
import { COMMUNITY_RADAR_WARNING, FALLBACK_RADAR_WARNING, type RadarMarker } from "@/lib/domain/radar";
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

const logFailure = (provider: string, error: unknown) =>
  console.warn(`[radar] ${provider} kullanılamadı:`, error instanceof Error ? error.message : error);

/** Harici veri, yönetici onaylı topluluk noktalarıyla birleşir (BUG-05). Harici servis çökerse topluluk katmanı, topluluk katmanı çökerse harici veri kalır. */
export async function resolveRadars(
  external: RadarProvider = new ExternalRadarProvider(process.env.RADAR_API_URL),
  community: RadarProvider = new CommunityRadarProvider(),
): Promise<ResolvedRadars> {
  let radars: RadarMarker[];
  try {
    radars = await external.list();
  } catch (error) {
    logFailure("Harici servis", error);
    return { radars: await community.list(), source: "COMMUNITY", notice: FALLBACK_RADAR_WARNING };
  }
  try {
    return { radars: [...radars, ...(await community.list())], source: "EXTERNAL", notice: null };
  } catch (error) {
    logFailure("Topluluk katmanı", error);
    return { radars, source: "EXTERNAL", notice: COMMUNITY_RADAR_WARNING };
  }
}
