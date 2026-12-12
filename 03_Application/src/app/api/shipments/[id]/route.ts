import { apiHandler, json } from "@/server/http";
import { getShipment } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

export const GET = apiHandler<RouteContext<"/api/shipments/[id]">>(async (_request, ctx) => {
  const user = await requireApiUser();
  return json(await getShipment(user, (await ctx.params).id));
});
