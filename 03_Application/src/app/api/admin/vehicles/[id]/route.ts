import { verificationSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { verifyVehicle } from "@/server/services/admin-service";
import { requireApiUser } from "@/server/session";

export const PATCH = apiHandler<RouteContext<"/api/admin/vehicles/[id]">>(async (request, ctx) => {
  await requireApiUser(["ADMIN"]);
  const { status } = await parseBody(request, verificationSchema);
  return json(await verifyVehicle((await ctx.params).id, status));
});
