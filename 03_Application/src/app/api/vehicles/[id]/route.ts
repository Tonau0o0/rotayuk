import { vehicleSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { updateVehicle } from "@/server/services/vehicle-service";
import { requireApiUser } from "@/server/session";

export const PATCH = apiHandler<RouteContext<"/api/vehicles/[id]">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  return json(await updateVehicle(user.id, id, await parseBody(request, vehicleSchema)));
});
