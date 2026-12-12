import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { createVehicleBlock, listVehicleBlocks } from "@/server/services/vehicle-block-service";
import { createVehicleBlockSchema } from "@/lib/validation/schemas";

type Ctx = RouteContext<"/api/vehicles/[id]/blocks">;

/** GET /api/vehicles/:id/blocks — owner's "kullanım dışı" records of the vehicle. */
export const GET = apiHandler<Ctx>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  return json(await listVehicleBlocks(user, id));
});

/**
 * POST /api/vehicles/:id/blocks — mark the vehicle unavailable for [startAt, endAt).
 * Rejected (409) when it overlaps a listing with committed cargo; overlapping
 * open listings become INACTIVE and their pending requests are rejected.
 */
export const POST = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  const input = await parseBody(request, createVehicleBlockSchema);
  return json(await createVehicleBlock(user, id, input), 201);
});
