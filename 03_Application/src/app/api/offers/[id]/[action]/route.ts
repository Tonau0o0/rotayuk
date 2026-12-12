import { offerActionSchema } from "@/lib/validation/schemas";
import { apiHandler, json } from "@/server/http";
import { acceptOffer, rejectOffer, withdrawOffer } from "@/server/services/offer-service";
import { requireApiUser } from "@/server/session";

const ACTIONS = { accept: acceptOffer, reject: rejectOffer, withdraw: withdrawOffer };

/** POST /api/offers/:id/accept | reject | withdraw */
export const POST = apiHandler<RouteContext<"/api/offers/[id]/[action]">>(async (_request, ctx) => {
  const user = await requireApiUser(["SHIPPER", "CARRIER"]);
  const { id, action } = await ctx.params;
  return json(await ACTIONS[offerActionSchema.parse(action)](user, id));
});
