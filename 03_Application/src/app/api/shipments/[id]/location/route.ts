import { locationSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { getLatestLocation, recordLocation } from "@/server/services/shipment-service";
import { getCurrentUser, requireApiUser } from "@/server/session";

type Ctx = RouteContext<"/api/shipments/[id]/location">;

/** BR-06: yalnız YOLDA iken ve ilgili yük sahibine 200; aksi 403 (oturum yoksa 401). */
export const GET = apiHandler<Ctx>(async (_request, ctx) => {
  return json({ location: await getLatestLocation(await getCurrentUser(), (await ctx.params).id) });
});

export const POST = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const point = await parseBody(request, locationSchema);
  return json(await recordLocation(user, (await ctx.params).id, point), 201);
});
