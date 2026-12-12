import { cancelSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { cancelShipment } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/shipments/[id]/cancel">>(async (request, ctx) => {
  const user = await requireApiUser();
  const { reason } = await parseBody(request, cancelSchema);
  await cancelShipment(user, (await ctx.params).id, reason);
  return json({ status: "IPTAL_EDILDI" });
});
