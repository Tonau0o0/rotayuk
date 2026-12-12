import { apiHandler, json } from "@/server/http";
import { cancelLoad } from "@/server/services/load-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/loads/[id]/cancel">>(async (_request, ctx) => {
  const user = await requireApiUser(["SHIPPER"]);
  await cancelLoad(user.id, (await ctx.params).id);
  return json({ status: "IPTAL_EDILDI" });
});
