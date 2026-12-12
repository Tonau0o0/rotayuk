import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { deleteVehicleBlock, endVehicleBlockNow } from "@/server/services/vehicle-block-service";
import { updateVehicleBlockSchema } from "@/lib/validation/schemas";

type Ctx = RouteContext<"/api/vehicles/[id]/blocks/[blockId]">;

/** PATCH /api/vehicles/:id/blocks/:blockId — { action: "END_NOW" } pulls the end back to now. */
export const PATCH = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id, blockId } = await ctx.params;
  await parseBody(request, updateVehicleBlockSchema);
  return json(await endVehicleBlockNow(user, id, blockId));
});

/** DELETE /api/vehicles/:id/blocks/:blockId — removes the record; freed listings become ACTIVE again. */
export const DELETE = apiHandler<Ctx>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id, blockId } = await ctx.params;
  return json(await deleteVehicleBlock(user, id, blockId));
});
