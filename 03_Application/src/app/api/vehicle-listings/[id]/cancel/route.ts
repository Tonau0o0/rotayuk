import { apiHandler, json } from "@/server/http";
import { cancelVehicleListing } from "@/server/services/vehicle-listing-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/vehicle-listings/[id]/cancel">>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  await cancelVehicleListing(user.id, (await ctx.params).id);
  return json({ status: "CANCELLED" });
});
