import { delaySchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { reportDelay } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/shipments/[id]/delays">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const input = await parseBody(request, delaySchema);
  return json(await reportDelay(user, (await ctx.params).id, input), 201);
});
