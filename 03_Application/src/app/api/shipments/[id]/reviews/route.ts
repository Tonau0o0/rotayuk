import { reviewSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { createReview } from "@/server/services/review-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler<RouteContext<"/api/shipments/[id]/reviews">>(async (request, ctx) => {
  const user = await requireApiUser(["SHIPPER", "CARRIER"]);
  const input = await parseBody(request, reviewSchema);
  return json(await createReview(user, (await ctx.params).id, input), 201);
});
