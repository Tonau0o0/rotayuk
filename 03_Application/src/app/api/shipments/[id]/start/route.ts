import { apiHandler, json } from "@/server/http";
import { startShipment } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/shipments/[id]/start">>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  await startShipment(user, (await ctx.params).id);
  return json({ status: "YOLDA" });
});
