import { apiHandler, json } from "@/server/http";
import { publishLoad } from "@/server/services/load-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/loads/[id]/publish">>(async (_request, ctx) => {
  const user = await requireApiUser(["SHIPPER"]);
  return json(await publishLoad(user.id, (await ctx.params).id));
});
