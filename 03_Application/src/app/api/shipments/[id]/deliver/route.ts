import { deliverSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { deliverShipment } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/shipments/[id]/deliver">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { code } = await parseBody(request, deliverSchema);
  await deliverShipment(user, (await ctx.params).id, code);
  return json({ status: "TESLIM_EDILDI" });
});
