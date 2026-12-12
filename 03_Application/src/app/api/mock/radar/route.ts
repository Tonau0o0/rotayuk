import { z } from "zod";
import { syntheticRadars } from "@/lib/geo/synthetic-data";
import { notFound } from "@/server/errors";
import { apiHandler, json, parseBody, parseQuery } from "@/server/http";

/**
 * Harici trafik/radar servisinin depo içi SAHTE karşılığı (A-03). Yalnız ENABLE_MOCK_RADAR=true iken açıktır.
 * Hata enjeksiyonu: GET ?delayMs=&status= ile tek istek, PUT ile sonraki tüm istekler için.
 */
const faultSchema = z.object({
  delayMs: z.coerce.number().int().min(0).max(30_000).optional(),
  status: z.coerce.number().int().min(200).max(599).optional(),
});
type Fault = z.infer<typeof faultSchema>;

const store = globalThis as unknown as { mockRadarFault?: Fault };

function assertEnabled(): void {
  if (process.env.ENABLE_MOCK_RADAR !== "true") throw notFound();
}

export const GET = apiHandler(async (request) => {
  assertEnabled();
  const { delayMs = 0, status = 200 } = { ...store.mockRadarFault, ...parseQuery(request, faultSchema) };
  if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
  if (status >= 400) return json({ message: "Sahte servis hatası" }, status);
  return json({ points: syntheticRadars(120, 7) });
});

export const PUT = apiHandler(async (request) => {
  assertEnabled();
  store.mockRadarFault = await parseBody(request, faultSchema);
  return json(store.mockRadarFault);
});
